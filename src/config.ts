export interface UmengConfig {
  apiKey: string;
  apiSecurity: string;
  host: string;
  timeoutMs: number;
  defaultAppkey?: string;
}

function readRequiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function readNumberEnv(name: string, fallback: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;

  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`Invalid environment variable ${name}: expected positive number, got ${raw}`);
  }

  return value;
}

export function loadConfig(): UmengConfig {
  return {
    apiKey: readRequiredEnv('UMENG_API_KEY'),
    apiSecurity: readRequiredEnv('UMENG_API_SECURITY'),
    host: process.env.UMENG_HOST?.trim() || 'gateway.open.umeng.com',
    timeoutMs: readNumberEnv('UMENG_TIMEOUT_MS', 20_000),
    defaultAppkey: process.env.UMENG_DEFAULT_APPKEY?.trim() || undefined
  };
}
