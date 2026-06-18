import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import * as z from 'zod/v4';
import type { UmengConfig } from './config.js';
import type { AppInfo, UmengParams } from './types.js';
import { UmengClient, UmengOpenApiError } from './umeng-client.js';
import { UAPP_API_DEFINITIONS, type UappApiDefinition, type UappParamDefinition } from './uapp-api-definitions.js';

function jsonResult(value: unknown) {
  return {
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify(value, null, 2)
      }
    ]
  };
}

function jsonError(error: unknown) {
  const body =
    error instanceof UmengOpenApiError
      ? {
          ok: false,
          error: error.message,
          details: error.details
        }
      : error instanceof Error
        ? {
            ok: false,
            error: error.message,
            name: error.name
          }
        : {
            ok: false,
            error: String(error)
          };

  return {
    isError: true,
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify(body, null, 2)
      }
    ]
  };
}

async function safeTool<T>(fn: () => Promise<T> | T) {
  try {
    return jsonResult(await fn());
  } catch (error) {
    return jsonError(error);
  }
}

function normalizeText(value: unknown): string {
  return String(value ?? '').trim().toLowerCase();
}

function getAppkeyFromApp(app: AppInfo): string | undefined {
  return app.appkey || app.appKey || app.app_key;
}

function compactAppInfo(app: AppInfo) {
  return {
    appkey: getAppkeyFromApp(app),
    name: app.name || app.appName || app.displayName,
    platform: app.platform || app.platformName,
    raw: app
  };
}

function createAppkeyResolver(defaultAppkey?: string) {
  return (appkey?: string) => {
    const resolved = appkey?.trim() || defaultAppkey;
    if (!resolved) {
      throw new Error('Missing appkey. Pass appkey explicitly or set UMENG_DEFAULT_APPKEY. You can call umeng_get_all_apps first to find appkey.');
    }
    return resolved;
  };
}

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD');
const periodTypeSchema = z.enum(['daily', 'weekly', 'monthly', '7day', '30day']).default('daily');
const methodSchema = z.enum(['GET', 'POST']).default('GET');
const rawParamValueSchema = z.union([z.string(), z.number(), z.boolean(), z.null()]);
const periodTypeValueSchema = z.enum(['daily', 'weekly', 'monthly', '7day', '30day']);
const statTypeValueSchema = z.enum(['daily', 'daily_per_launch']);
const retentionTypeValueSchema = z.enum(['newUser', 'activeUser']);

function schemaForUappParam(param: UappParamDefinition) {
  let schema: z.ZodType;

  if (param.name === 'appkey') {
    schema = z.string().optional();
  } else if (param.name === 'startDate' || param.name === 'endDate' || param.name === 'date') {
    schema = dateSchema;
  } else if (param.name === 'periodType') {
    schema = periodTypeValueSchema;
  } else if (param.name === 'statType') {
    schema = statTypeValueSchema;
  } else if (param.name === 'type' && param.description.includes('Retention')) {
    schema = retentionTypeValueSchema;
  } else if (param.type === 'Integer') {
    const numberSchema = z.number().int().positive();
    schema = param.name === 'perPage' ? numberSchema.max(100) : numberSchema;
  } else if (param.type === 'Boolean') {
    schema = z.boolean();
  } else {
    schema = param.required ? z.string().min(1) : z.string();
  }

  if (param.defaultValue !== undefined && param.defaultValue !== '') {
    const defaultValue = param.type === 'Integer' ? Number(param.defaultValue) : param.type === 'Boolean' ? param.defaultValue === 'true' : param.defaultValue;
    schema = schema.default(defaultValue);
  } else if (!param.required || param.name === 'appkey') {
    schema = schema.optional();
  }

  return schema.describe(param.description);
}

function schemaForUappApi(api: UappApiDefinition) {
  return Object.fromEntries(api.params.map(param => [param.name, schemaForUappParam(param)]));
}

function paramsForUappApi(args: Record<string, unknown>, api: UappApiDefinition, resolveAppkey: (appkey?: string) => string): UmengParams {
  const params: UmengParams = {};

  for (const param of api.params) {
    if (param.name === 'appkey') {
      params.appkey = resolveAppkey(typeof args.appkey === 'string' ? args.appkey : undefined);
      continue;
    }

    const value = args[param.name];
    if (value !== undefined && value !== null && value !== '') {
      params[param.name] = value as string | number | boolean;
    }
  }

  return params;
}

export function createServer(config: UmengConfig) {
  const client = new UmengClient({
    apiKey: config.apiKey,
    apiSecurity: config.apiSecurity,
    host: config.host,
    timeoutMs: config.timeoutMs
  });

  const resolveAppkey = createAppkeyResolver(config.defaultAppkey);

  const server = new McpServer({
    name: 'umeng-openapi-mcp-server',
    version: '1.0.0'
  });

  server.registerTool(
    'umeng_ping',
    {
      title: 'Check Umeng MCP server status',
      description: 'Check whether this MCP server is running and whether required environment variables were loaded.',
      inputSchema: {}
    },
    async () =>
      jsonResult({
        ok: true,
        server: 'umeng-openapi-mcp-server',
        host: config.host,
        timeoutMs: config.timeoutMs,
        hasDefaultAppkey: Boolean(config.defaultAppkey),
        uappToolCount: UAPP_API_DEFINITIONS.length
      })
  );

  server.registerTool(
    'umeng_get_app_list',
    {
      title: 'Get Umeng app list by page',
      description: 'Query Umeng U-App application list. Use this to find appkey before calling statistics tools.',
      inputSchema: {
        page: z.number().int().positive().default(1).describe('Page number, starts from 1'),
        perPage: z.number().int().positive().max(100).default(10).describe('Items per page, maximum 100'),
        accessToken: z.string().optional().describe('Optional access token parameter supported by Umeng OpenAPI')
      }
    },
    async ({ page, perPage, accessToken }) => safeTool(() => client.getAppList(page, perPage, accessToken))
  );

  for (const api of UAPP_API_DEFINITIONS) {
    server.registerTool(
      api.toolName,
      {
        title: api.title,
        description: `${api.description} Official API: ${api.apiName}.`,
        inputSchema: schemaForUappApi(api)
      },
      async args =>
        safeTool(() =>
          client.call({
            apiName: api.apiName,
            params: paramsForUappApi(args as Record<string, unknown>, api, resolveAppkey)
          })
        )
    );
  }

  server.registerTool(
    'umeng_get_all_apps',
    {
      title: 'Get all Umeng apps',
      description: 'Fetch all Umeng U-App applications by paging through umeng.uapp.getAppList and normalize common appkey fields.',
      inputSchema: {
        maxPages: z.number().int().positive().max(200).default(20).describe('Maximum pages to fetch, used as a safety limit')
      }
    },
    async ({ maxPages }) =>
      safeTool(async () => {
        const apps = await client.getAllApps(maxPages);
        return apps.map(compactAppInfo);
      })
  );

  server.registerTool(
    'umeng_find_apps',
    {
      title: 'Find Umeng apps by keyword',
      description: 'Search applications by app name, platform, or appkey. This is useful when the agent only knows part of the app name.',
      inputSchema: {
        keyword: z.string().min(1).describe('Keyword to match against app name, appkey, platform and raw JSON'),
        maxPages: z.number().int().positive().max(200).default(20)
      }
    },
    async ({ keyword, maxPages }) =>
      safeTool(async () => {
        const apps = await client.getAllApps(maxPages);
        const needle = normalizeText(keyword);
        return apps
          .filter(app => normalizeText(JSON.stringify(app)).includes(needle))
          .map(compactAppInfo);
      })
  );

  server.registerTool(
    'umeng_get_daily_data',
    {
      title: 'Get daily statistics',
      description: 'Get daily core statistics for a specific Umeng U-App appkey and date.',
      inputSchema: {
        appkey: z.string().optional().describe('Umeng appkey. If omitted, UMENG_DEFAULT_APPKEY will be used.'),
        date: dateSchema.describe('Date in YYYY-MM-DD format'),
        channel: z.string().optional().describe('Optional channel filter')
      }
    },
    async ({ appkey, date, channel }) => safeTool(() => client.getDailyData(resolveAppkey(appkey), date, channel))
  );

  server.registerTool(
    'umeng_get_today_yesterday_data',
    {
      title: 'Get today and yesterday statistics',
      description: 'Get today and yesterday core statistics for a specific Umeng U-App appkey.',
      inputSchema: {
        appkey: z.string().optional().describe('Umeng appkey. If omitted, UMENG_DEFAULT_APPKEY will be used.')
      }
    },
    async ({ appkey }) => safeTool(() => client.getTodayYesterdayData(resolveAppkey(appkey)))
  );

  server.registerTool(
    'umeng_get_new_users',
    {
      title: 'Get new users trend',
      description: 'Get new-user trend data for a date range.',
      inputSchema: {
        appkey: z.string().optional().describe('Umeng appkey. If omitted, UMENG_DEFAULT_APPKEY will be used.'),
        startDate: dateSchema.describe('Start date in YYYY-MM-DD format'),
        endDate: dateSchema.describe('End date in YYYY-MM-DD format'),
        periodType: periodTypeSchema.describe('Aggregation period')
      }
    },
    async ({ appkey, startDate, endDate, periodType }) =>
      safeTool(() => client.getNewUsers(resolveAppkey(appkey), startDate, endDate, periodType))
  );

  server.registerTool(
    'umeng_get_active_users',
    {
      title: 'Get active users trend',
      description: 'Get active-user trend data for a date range.',
      inputSchema: {
        appkey: z.string().optional().describe('Umeng appkey. If omitted, UMENG_DEFAULT_APPKEY will be used.'),
        startDate: dateSchema.describe('Start date in YYYY-MM-DD format'),
        endDate: dateSchema.describe('End date in YYYY-MM-DD format'),
        periodType: periodTypeSchema.describe('Aggregation period')
      }
    },
    async ({ appkey, startDate, endDate, periodType }) =>
      safeTool(() => client.getActiveUsers(resolveAppkey(appkey), startDate, endDate, periodType))
  );

  server.registerTool(
    'umeng_get_launches',
    {
      title: 'Get launches trend',
      description: 'Get app launches/startup count trend data for a date range.',
      inputSchema: {
        appkey: z.string().optional().describe('Umeng appkey. If omitted, UMENG_DEFAULT_APPKEY will be used.'),
        startDate: dateSchema.describe('Start date in YYYY-MM-DD format'),
        endDate: dateSchema.describe('End date in YYYY-MM-DD format'),
        periodType: periodTypeSchema.describe('Aggregation period')
      }
    },
    async ({ appkey, startDate, endDate, periodType }) =>
      safeTool(() => client.getLaunches(resolveAppkey(appkey), startDate, endDate, periodType))
  );

  server.registerTool(
    'umeng_get_durations',
    {
      title: 'Get usage duration statistics',
      description: 'Get app usage-duration statistics for one date.',
      inputSchema: {
        appkey: z.string().optional().describe('Umeng appkey. If omitted, UMENG_DEFAULT_APPKEY will be used.'),
        date: dateSchema.describe('Date in YYYY-MM-DD format'),
        statType: z.enum(['daily', 'daily_per_launch']).default('daily').describe('Duration statistic type'),
        channel: z.string().optional().describe('Optional channel filter'),
        version: z.string().optional().describe('Optional app version filter')
      }
    },
    async ({ appkey, date, statType, channel, version }) =>
      safeTool(() => client.getDurations(resolveAppkey(appkey), date, statType, channel, version))
  );

  server.registerTool(
    'umeng_get_app_summary',
    {
      title: 'Get app summary',
      description: 'Convenience tool: returns today/yesterday data and optionally daily data for a specified date.',
      inputSchema: {
        appkey: z.string().optional().describe('Umeng appkey. If omitted, UMENG_DEFAULT_APPKEY will be used.'),
        date: dateSchema.optional().describe('Optional date in YYYY-MM-DD format. If provided, daily data will also be fetched.'),
        channel: z.string().optional().describe('Optional channel filter for daily data')
      }
    },
    async ({ appkey, date, channel }) =>
      safeTool(async () => {
        const resolvedAppkey = resolveAppkey(appkey);
        const todayYesterday = await client.getTodayYesterdayData(resolvedAppkey);
        const daily = date ? await client.getDailyData(resolvedAppkey, date, channel) : undefined;
        return {
          appkey: resolvedAppkey,
          todayYesterday,
          ...(date ? { dailyDate: date, daily } : {})
        };
      })
  );

  server.registerTool(
    'umeng_raw_call',
    {
      title: 'Call raw Umeng OpenAPI',
      description: 'Advanced tool for calling any Umeng OpenAPI by apiName. Use this when a specific endpoint is not wrapped yet.',
      inputSchema: {
        apiName: z.string().min(1).describe('For example: umeng.uapp.getDailyData'),
        params: z.record(z.string(), rawParamValueSchema).optional().describe('Business parameters, excluding _aop_signature'),
        namespace: z.string().default('com.umeng.uapp').describe('OpenAPI namespace'),
        version: z.number().int().positive().default(1).describe('OpenAPI version'),
        method: methodSchema.describe('HTTP method')
      }
    },
    async ({ apiName, params, namespace, version, method }) =>
      safeTool(() =>
        client.call({
          apiName,
          params: params as UmengParams | undefined,
          namespace,
          version,
          method
        })
      )
  );

  return server;
}
