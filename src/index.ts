#!/usr/bin/env node
import 'dotenv/config';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { loadConfig } from './config.js';
import { createServer } from './server.js';

function readArgValue(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  if (index >= 0) return process.argv[index + 1];

  const prefix = `${name}=`;
  const arg = process.argv.find(item => item.startsWith(prefix));
  return arg?.slice(prefix.length);
}

async function main() {
  const transportName = readArgValue('--transport') || 'stdio';

  if (transportName !== 'stdio') {
    throw new Error(`Unsupported transport: ${transportName}. This package currently supports stdio for local Agent integration.`);
  }

  const config = loadConfig();
  const server = createServer(config);
  const transport = new StdioServerTransport();

  await server.connect(transport);
}

main().catch(error => {
  // stdio MCP 的 stdout 会被协议占用，所以日志必须打到 stderr。
  console.error('[umeng-openapi-mcp-server] fatal:', error instanceof Error ? error.message : error);
  process.exit(1);
});
