export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export type UmengParams = Record<string, string | number | boolean | null | undefined>;

export type UmengHttpMethod = 'GET' | 'POST';

export interface UmengClientOptions {
  apiKey: string;
  apiSecurity: string;
  host?: string;
  timeoutMs?: number;
}

export interface UmengCallOptions {
  apiName: string;
  params?: UmengParams;
  namespace?: string;
  version?: number;
  protocol?: string;
  method?: UmengHttpMethod;
}

export interface AppInfo {
  appkey?: string;
  appKey?: string;
  app_key?: string;
  name?: string;
  appName?: string;
  displayName?: string;
  platform?: string | number;
  platformName?: string;
  [key: string]: unknown;
}
