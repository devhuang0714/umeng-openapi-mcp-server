export type UappParamType = 'String' | 'Integer' | 'Boolean';

export interface UappParamDefinition {
  name: string;
  type: UappParamType;
  required: boolean;
  description: string;
  defaultValue?: string;
}

export interface UappApiDefinition {
  apiName: string;
  toolName: string;
  title: string;
  description: string;
  params: UappParamDefinition[];
}

const appkey = {
  name: 'appkey',
  type: 'String',
  required: true,
  description: 'Umeng appkey. If omitted, UMENG_DEFAULT_APPKEY will be used.'
} as const;

const startDate = { name: 'startDate', type: 'String', required: true, description: 'Start date in YYYY-MM-DD format.' } as const;
const endDate = { name: 'endDate', type: 'String', required: true, description: 'End date in YYYY-MM-DD format.' } as const;
const date = { name: 'date', type: 'String', required: true, description: 'Date in YYYY-MM-DD format.' } as const;
const periodType = {
  name: 'periodType',
  type: 'String',
  required: false,
  description: 'Aggregation period: daily, weekly, monthly, 7day, or 30day when supported by the API.',
  defaultValue: 'daily'
} as const;
const page = { name: 'page', type: 'Integer', required: false, description: 'Page number, starts from 1.', defaultValue: '1' } as const;
const perPage = { name: 'perPage', type: 'Integer', required: false, description: 'Items per page, maximum 100.', defaultValue: '10' } as const;
const channel = { name: 'channel', type: 'String', required: false, description: 'Optional channel filter. Pass one channel only.' } as const;
const version = { name: 'version', type: 'String', required: false, description: 'Optional app version filter. Pass one version only.' } as const;
const channels = { name: 'channels', type: 'String', required: false, description: 'Optional channel names filter. Use the format expected by Umeng OpenAPI.' } as const;
const versions = { name: 'versions', type: 'String', required: false, description: 'Optional version names filter. Use the format expected by Umeng OpenAPI.' } as const;
const eventName = { name: 'eventName', type: 'String', required: true, description: 'Custom event name.' } as const;
const eventParamName = { name: 'eventParamName', type: 'String', required: true, description: 'Custom event parameter name.' } as const;

export const UAPP_API_DEFINITIONS: UappApiDefinition[] = [
  {
    apiName: 'umeng.uapp.createApp',
    toolName: 'umeng_uapp_create_app',
    title: 'U-App create app data source',
    description: 'Create a U-App data source.',
    params: [
      { name: 'name', type: 'String', required: true, description: 'Application name.' },
      { name: 'type', type: 'String', required: true, description: 'Data source type. Official example: app.' },
      { name: 'platform', type: 'String', required: true, description: 'Platform: iphone, ipad, android, wphone, or h5app.' },
      { name: 'language', type: 'String', required: true, description: 'Language: CN or OTHER.' },
      { name: 'firstLevel', type: 'String', required: true, description: 'First-level category.' },
      { name: 'secondLevel', type: 'String', required: true, description: 'Second-level category.' },
      { name: 'description', type: 'String', required: false, description: 'Optional application description.' }
    ]
  },
  {
    apiName: 'umeng.uapp.getNewAccounts',
    toolName: 'umeng_uapp_get_new_accounts',
    title: 'U-App get new accounts',
    description: 'Get new account trend data. This API is only for game apps.',
    params: [appkey, startDate, endDate, periodType, channel]
  },
  {
    apiName: 'umeng.uapp.getActiveAccounts',
    toolName: 'umeng_uapp_get_active_accounts',
    title: 'U-App get active accounts',
    description: 'Get active account trend data. This API is only for game apps.',
    params: [appkey, startDate, endDate, periodType, channel]
  },
  {
    apiName: 'umeng.uapp.event.create',
    toolName: 'umeng_uapp_event_create',
    title: 'U-App create custom event',
    description: 'Create a custom event.',
    params: [
      appkey,
      { name: 'eventName', type: 'String', required: true, description: 'Custom event name.' },
      { name: 'eventDisplayName', type: 'String', required: true, description: 'Custom event display name.' },
      { name: 'eventType', type: 'Boolean', required: false, description: 'true for calculation event, false for counting event.', defaultValue: 'false' }
    ]
  },
  {
    apiName: 'umeng.uapp.getLaunchesByChannelOrVersion',
    toolName: 'umeng_uapp_get_launches_by_channel_or_version',
    title: 'U-App get launches by channel or version',
    description: 'Get launch counts by channel or version filters.',
    params: [appkey, startDate, endDate, { ...periodType, required: true }, channels, versions]
  },
  {
    apiName: 'umeng.uapp.getActiveUsersByChannelOrVersion',
    toolName: 'umeng_uapp_get_active_users_by_channel_or_version',
    title: 'U-App get active users by channel or version',
    description: 'Get active users by channel or version filters.',
    params: [appkey, startDate, endDate, { ...periodType, required: true }, channels, versions]
  },
  {
    apiName: 'umeng.uapp.getNewUsersByChannelOrVersion',
    toolName: 'umeng_uapp_get_new_users_by_channel_or_version',
    title: 'U-App get new users by channel or version',
    description: 'Get new users by channel or version filters.',
    params: [appkey, startDate, endDate, { ...periodType, required: true }, channels, versions]
  },
  {
    apiName: 'umeng.uapp.event.param.getValueDurationList',
    toolName: 'umeng_uapp_event_param_get_value_duration_list',
    title: 'U-App get event parameter value duration list',
    description: 'Get usage duration by custom event parameter value.',
    params: [appkey, startDate, endDate, eventName, eventParamName]
  },
  {
    apiName: 'umeng.uapp.getTodayYesterdayData',
    toolName: 'umeng_uapp_get_today_yesterday_data',
    title: 'U-App get today and yesterday data',
    description: 'Get today and yesterday statistics for an app.',
    params: [appkey]
  },
  {
    apiName: 'umeng.uapp.getYesterdayData',
    toolName: 'umeng_uapp_get_yesterday_data',
    title: 'U-App get yesterday data',
    description: 'Get yesterday statistics for an app.',
    params: [appkey]
  },
  {
    apiName: 'umeng.uapp.getTodayData',
    toolName: 'umeng_uapp_get_today_data',
    title: 'U-App get today data',
    description: 'Get today statistics for an app.',
    params: [appkey]
  },
  {
    apiName: 'umeng.uapp.event.getUniqueUsers',
    toolName: 'umeng_uapp_event_get_unique_users',
    title: 'U-App get custom event unique users',
    description: 'Get unique user statistics for a custom event.',
    params: [appkey, startDate, endDate, eventName]
  },
  {
    apiName: 'umeng.uapp.getAllAppData',
    toolName: 'umeng_uapp_get_all_app_data',
    title: 'U-App get all app data',
    description: 'Get yesterday and today base statistics for all apps.',
    params: []
  },
  {
    apiName: 'umeng.uapp.getAppCount',
    toolName: 'umeng_uapp_get_app_count',
    title: 'U-App get app count',
    description: 'Get the number of apps for the current OpenAPI account.',
    params: []
  },
  {
    apiName: 'umeng.uapp.getChannelData',
    toolName: 'umeng_uapp_get_channel_data',
    title: 'U-App get channel data',
    description: 'Get statistics grouped by distribution channel.',
    params: [appkey, date, perPage, page]
  },
  {
    apiName: 'umeng.uapp.getVersionData',
    toolName: 'umeng_uapp_get_version_data',
    title: 'U-App get version data',
    description: 'Get statistics grouped by app version.',
    params: [appkey, date]
  },
  {
    apiName: 'umeng.uapp.event.param.getData',
    toolName: 'umeng_uapp_event_param_get_data',
    title: 'U-App get event parameter value data',
    description: 'Get custom event parameter statistics grouped by parameter value.',
    params: [appkey, startDate, endDate, eventName, eventParamName, { name: 'paramValueName', type: 'String', required: true, description: 'Custom event parameter value name.' }]
  },
  {
    apiName: 'umeng.uapp.event.param.getValueList',
    toolName: 'umeng_uapp_event_param_get_value_list',
    title: 'U-App get event parameter value list',
    description: 'Get available values for a custom event parameter.',
    params: [appkey, startDate, endDate, eventName, eventParamName]
  },
  {
    apiName: 'umeng.uapp.event.getData',
    toolName: 'umeng_uapp_event_get_data',
    title: 'U-App get custom event data',
    description: 'Get statistics for a custom event.',
    params: [appkey, startDate, endDate, eventName]
  },
  {
    apiName: 'umeng.uapp.event.param.list',
    toolName: 'umeng_uapp_event_param_list',
    title: 'U-App list custom event parameters',
    description: 'List parameters for a custom event.',
    params: [startDate, endDate, { name: 'eventId', type: 'String', required: true, description: 'Event ID from umeng.uapp.event.list.' }, appkey]
  },
  {
    apiName: 'umeng.uapp.event.list',
    toolName: 'umeng_uapp_event_list',
    title: 'U-App list custom events',
    description: 'List custom events.',
    params: [appkey, startDate, endDate, perPage, page, version]
  },
  {
    apiName: 'umeng.uapp.getRetentions',
    toolName: 'umeng_uapp_get_retentions',
    title: 'U-App get retentions',
    description: 'Get retention statistics for new or active users.',
    params: [
      appkey,
      startDate,
      endDate,
      periodType,
      channel,
      version,
      { name: 'type', type: 'String', required: false, description: 'Retention type: newUser or activeUser. Defaults to newUser.' }
    ]
  },
  {
    apiName: 'umeng.uapp.getDurations',
    toolName: 'umeng_uapp_get_durations',
    title: 'U-App get durations',
    description: 'Get app usage duration statistics.',
    params: [
      appkey,
      date,
      { name: 'statType', type: 'String', required: false, description: 'Duration statistic type: daily or daily_per_launch.', defaultValue: 'daily' },
      channel,
      version
    ]
  },
  {
    apiName: 'umeng.uapp.getLaunches',
    toolName: 'umeng_uapp_get_launches',
    title: 'U-App get launches',
    description: 'Get app launch count trend data.',
    params: [appkey, startDate, endDate, periodType]
  },
  {
    apiName: 'umeng.uapp.getActiveUsers',
    toolName: 'umeng_uapp_get_active_users',
    title: 'U-App get active users',
    description: 'Get active user trend data.',
    params: [appkey, startDate, endDate, periodType]
  },
  {
    apiName: 'umeng.uapp.getNewUsers',
    toolName: 'umeng_uapp_get_new_users',
    title: 'U-App get new users',
    description: 'Get new user trend data.',
    params: [appkey, startDate, endDate, periodType]
  },
  {
    apiName: 'umeng.uapp.getDailyData',
    toolName: 'umeng_uapp_get_daily_data',
    title: 'U-App get daily data',
    description: 'Get statistics for a specific app and date.',
    params: [appkey, date, version, channel]
  },
  {
    apiName: 'umeng.uapp.getAppList',
    toolName: 'umeng_uapp_get_app_list',
    title: 'U-App get app list',
    description: 'Get the current user app list.',
    params: [page, perPage, { name: 'accessToken', type: 'String', required: false, description: 'Optional access token parameter supported by Umeng OpenAPI.' }]
  }
];
