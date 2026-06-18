import { createHmac } from 'node:crypto';
import type { AppInfo, UmengCallOptions, UmengClientOptions, UmengHttpMethod, UmengParams } from './types.js';

export class UmengOpenApiError extends Error {
  constructor(
    message: string,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = 'UmengOpenApiError';
  }
}

export class UmengClient {
  private readonly apiKey: string;
  private readonly apiSecurity: string;
  private readonly host: string;
  private readonly timeoutMs: number;

  constructor(options: UmengClientOptions) {
    this.apiKey = options.apiKey;
    this.apiSecurity = options.apiSecurity;
    this.host = options.host || 'gateway.open.umeng.com';
    this.timeoutMs = options.timeoutMs ?? 20_000;
  }

  buildApiPath(apiName: string, namespace = 'com.umeng.uapp', version = 1, protocol = 'param2'): string {
    return `${protocol}/${version}/${namespace}/${apiName}/${this.apiKey}`;
  }

  buildUrl(apiPath: string): string {
    return `https://${this.host}/openapi/${apiPath}`;
  }

  cleanParams(params: UmengParams = {}): Record<string, string> {
    const result: Record<string, string> = {};

    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null) continue;
      result[key] = String(value);
    }

    return result;
  }

  sign(apiPath: string, params: Record<string, string>): string {
    const fragments = Object.entries(params)
      .filter(([key]) => key !== '_aop_signature')
      .map(([key, value]) => `${key}${value}`)
      .sort();

    const stringToSign = apiPath + fragments.join('');

    return createHmac('sha1', this.apiSecurity)
      .update(stringToSign, 'utf8')
      .digest('hex')
      .toUpperCase();
  }

  async call<T = unknown>(options: UmengCallOptions): Promise<T> {
    const {
      apiName,
      namespace = 'com.umeng.uapp',
      version = 1,
      protocol = 'param2',
      method = 'GET'
    } = options;

    const apiPath = this.buildApiPath(apiName, namespace, version, protocol);
    const params = this.cleanParams(options.params);

    // 友盟官方 SDK 请求中通常会带这个字段，保持兼容。
    params._aop_datePattern = 'yyyyMMddHHmmssSSSZ';
    params._aop_signature = this.sign(apiPath, params);

    return this.request<T>(this.buildUrl(apiPath), params, method);
  }

  private async request<T>(url: string, params: Record<string, string>, method: UmengHttpMethod): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const finalUrl = new URL(url);
      const init: RequestInit = {
        method,
        signal: controller.signal,
        headers: {
          Accept: 'application/json'
        }
      };

      if (method === 'GET') {
        for (const [key, value] of Object.entries(params)) {
          finalUrl.searchParams.set(key, value);
        }
      } else {
        init.headers = {
          ...init.headers,
          'Content-Type': 'application/x-www-form-urlencoded'
        };
        init.body = new URLSearchParams(params).toString();
      }

      const response = await fetch(finalUrl, init);
      const text = await response.text();

      if (!response.ok) {
        throw new UmengOpenApiError(`Umeng OpenAPI HTTP ${response.status}`, {
          status: response.status,
          body: text
        });
      }

      try {
        return JSON.parse(text) as T;
      } catch (error) {
        throw new UmengOpenApiError('Umeng OpenAPI returned non-JSON response', {
          body: text,
          error
        });
      }
    } catch (error) {
      if (error instanceof UmengOpenApiError) {
        throw error;
      }
      if (error instanceof Error && error.name === 'AbortError') {
        throw new UmengOpenApiError(`Umeng OpenAPI request timeout after ${this.timeoutMs}ms`);
      }
      throw new UmengOpenApiError('Umeng OpenAPI request failed', error);
    } finally {
      clearTimeout(timer);
    }
  }

  getAppList(page = 1, perPage = 10, accessToken?: string): Promise<unknown> {
    return this.call({
      apiName: 'umeng.uapp.getAppList',
      params: { page, perPage, accessToken }
    });
  }

  async getAllApps(maxPages = 20): Promise<AppInfo[]> {
    const apps: AppInfo[] = [];

    for (let page = 1; page <= maxPages; page += 1) {
      const data = (await this.getAppList(page)) as Record<string, unknown>;
      const appInfos = this.extractAppInfos(data);
      apps.push(...appInfos);

      const totalPage = this.extractTotalPage(data);
      if (totalPage !== undefined && page >= totalPage) break;
      if (totalPage === undefined && appInfos.length === 0) break;
    }

    return apps;
  }

  getDailyData(appkey: string, date: string, channel?: string): Promise<unknown> {
    return this.call({
      apiName: 'umeng.uapp.getDailyData',
      params: { appkey, date, channel }
    });
  }

  getTodayYesterdayData(appkey: string): Promise<unknown> {
    return this.call({
      apiName: 'umeng.uapp.getTodayYesterdayData',
      params: { appkey }
    });
  }

  getNewUsers(appkey: string, startDate: string, endDate: string, periodType = 'daily'): Promise<unknown> {
    return this.call({
      apiName: 'umeng.uapp.getNewUsers',
      params: { appkey, startDate, endDate, periodType }
    });
  }

  getActiveUsers(appkey: string, startDate: string, endDate: string, periodType = 'daily'): Promise<unknown> {
    return this.call({
      apiName: 'umeng.uapp.getActiveUsers',
      params: { appkey, startDate, endDate, periodType }
    });
  }

  getLaunches(appkey: string, startDate: string, endDate: string, periodType = 'daily'): Promise<unknown> {
    return this.call({
      apiName: 'umeng.uapp.getLaunches',
      params: { appkey, startDate, endDate, periodType }
    });
  }

  getDurations(appkey: string, date: string, statType = 'daily', channel?: string, version?: string): Promise<unknown> {
    return this.call({
      apiName: 'umeng.uapp.getDurations',
      params: { appkey, date, statType, channel, version }
    });
  }

  extractAppInfos(data: Record<string, unknown>): AppInfo[] {
    const candidates = [
      data.appInfos,
      data.appList,
      data.apps,
      data.data,
      data.result
    ];

    for (const candidate of candidates) {
      if (Array.isArray(candidate)) {
        return candidate as AppInfo[];
      }

      if (candidate && typeof candidate === 'object') {
        const nested = candidate as Record<string, unknown>;
        for (const key of ['appInfos', 'appList', 'apps', 'list']) {
          if (Array.isArray(nested[key])) {
            return nested[key] as AppInfo[];
          }
        }
      }
    }

    return [];
  }

  extractTotalPage(data: Record<string, unknown>): number | undefined {
    const direct = this.asPositiveInt(data.totalPage ?? data.totalPages ?? data.pages);
    if (direct !== undefined) return direct;

    for (const key of ['data', 'result']) {
      const nested = data[key];
      if (nested && typeof nested === 'object') {
        const value = this.asPositiveInt((nested as Record<string, unknown>).totalPage ?? (nested as Record<string, unknown>).totalPages);
        if (value !== undefined) return value;
      }
    }

    return undefined;
  }

  private asPositiveInt(value: unknown): number | undefined {
    const numberValue = typeof value === 'string' ? Number(value) : value;
    if (typeof numberValue === 'number' && Number.isInteger(numberValue) && numberValue > 0) {
      return numberValue;
    }
    return undefined;
  }
}
