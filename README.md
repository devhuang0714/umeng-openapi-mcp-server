# umeng-openapi-mcp-server

基于 Node.js + TypeScript 实现的友盟 OpenAPI MCP Server，当前覆盖官方 `com.umeng.uapp` 命名空间下的 U-App 移动统计接口。

适合给 Codex、Claude Desktop、Cursor 等支持 MCP 的 Agent 使用。Agent 可以通过 MCP tools 查询应用列表、核心统计、留存、渠道/版本维度、自定义事件、游戏账号统计，也可以创建 U-App 数据源或自定义事件。

> `UMENG_API_KEY / UMENG_API_SECURITY` 是友盟 OpenAPI 账号级鉴权信息；`appkey` 是具体 App 的应用 ID，可以通过 `umeng_get_all_apps` 或 `umeng_uapp_get_app_list` 查询。

## 特性

- 覆盖官方 U-App 移动统计 `com.umeng.uapp` 下 28 个 OpenAPI 接口。
- 支持 MCP stdio，可直接接入 Codex、Claude Desktop、Cursor 等 Agent。
- 支持 `npx github:devhuang0714/umeng-openapi-mcp-server` 从 GitHub 直接安装运行。
- 内置友盟 OpenAPI HMAC-SHA1 签名逻辑。
- 支持 `UMENG_DEFAULT_APPKEY`，常用单 App 查询时可以省略 `appkey`。
- 保留 `umeng_raw_call`，可调用未来未封装的新接口。

## 环境要求

- Node.js >= 20
- npm / pnpm / yarn 均可

## Agent 快速配置

如果只是给 Agent 使用，通常不需要 clone 项目。直接在 MCP 配置里使用 GitHub npx：

```json
{
  "mcpServers": {
    "umeng": {
      "command": "npx",
      "args": [
        "-y",
        "github:devhuang0714/umeng-openapi-mcp-server",
        "--transport",
        "stdio"
      ],
      "env": {
        "UMENG_API_KEY": "你的apiKey",
        "UMENG_API_SECURITY": "你的apiSecurity",
        "UMENG_HOST": "gateway.open.umeng.com",
        "UMENG_TIMEOUT_MS": "20000",
        "UMENG_DEFAULT_APPKEY": ""
      }
    }
  }
}
```

首次运行时，`npx` 会从 GitHub 拉取源码并执行 `prepare -> npm run build`，所以仓库不需要提交 `dist/`。

## 本地安装与构建

```bash
npm install
npm run build
npm test
```

复制环境变量：

```bash
cp .env.example .env
```

填写：

```env
UMENG_API_KEY=你的友盟OpenAPI_apiKey
UMENG_API_SECURITY=你的友盟OpenAPI_apiSecurity
UMENG_HOST=gateway.open.umeng.com
UMENG_TIMEOUT_MS=20000
UMENG_DEFAULT_APPKEY=
```

## npx 使用

### 从 GitHub 直接使用

项目包含 `prepare` 脚本，`npx github:...` 安装时会自动运行 `npm run build` 生成 `dist/`，因此不需要把 `dist/` 提交到 GitHub。

```json
{
  "mcpServers": {
    "umeng": {
      "command": "npx",
      "args": [
        "-y",
        "github:devhuang0714/umeng-openapi-mcp-server",
        "--transport",
        "stdio"
      ],
      "env": {
        "UMENG_API_KEY": "你的apiKey",
        "UMENG_API_SECURITY": "你的apiSecurity",
        "UMENG_HOST": "gateway.open.umeng.com",
        "UMENG_TIMEOUT_MS": "20000",
        "UMENG_DEFAULT_APPKEY": ""
      }
    }
  }
}
```

### 发布到 npm 后使用

如果后续发布到 npm registry，可直接用包名启动：

```json
{
  "mcpServers": {
    "umeng": {
      "command": "npx",
      "args": ["-y", "umeng-openapi-mcp-server", "--transport", "stdio"],
      "env": {
        "UMENG_API_KEY": "你的apiKey",
        "UMENG_API_SECURITY": "你的apiSecurity"
      }
    }
  }
}
```

本地未发布时，可以在项目目录构建后测试 bin：

```bash
npm run build
npx --yes --package . umeng-openapi-mcp-server --transport stdio
```

也可以直接测试 GitHub 安装方式：

```bash
UMENG_API_KEY=你的apiKey \
UMENG_API_SECURITY=你的apiSecurity \
npx -y github:devhuang0714/umeng-openapi-mcp-server --transport stdio
```

## 本地开发

```bash
npm run dev
```

构建后启动：

```bash
npm run start
```

MCP Inspector：

```bash
npm run build
npm run inspect
```

## 暴露的 MCP Tools

### 基础工具

- `umeng_ping`: 检查 MCP Server 状态和环境变量加载情况。
- `umeng_get_app_list`: 分页查询 App 列表，参数支持 `page/perPage/accessToken`。
- `umeng_get_all_apps`: 自动翻页查询全部 App，并规范化输出 `appkey/name/platform/raw`。
- `umeng_find_apps`: 按关键词搜索 App。
- `umeng_get_app_summary`: 聚合查询今日/昨日数据，可选额外查询某天日统计。
- `umeng_raw_call`: 高级工具，直接按 `apiName/namespace/version/method/params` 调友盟 OpenAPI。

### U-App 全量接口工具

这些工具一一对应官方 `com.umeng.uapp` 的 U-App 移动统计接口，统一命名为 `umeng_uapp_*`：

| MCP tool | 官方 API |
| --- | --- |
| `umeng_uapp_create_app` | `umeng.uapp.createApp` |
| `umeng_uapp_get_new_accounts` | `umeng.uapp.getNewAccounts` |
| `umeng_uapp_get_active_accounts` | `umeng.uapp.getActiveAccounts` |
| `umeng_uapp_event_create` | `umeng.uapp.event.create` |
| `umeng_uapp_get_launches_by_channel_or_version` | `umeng.uapp.getLaunchesByChannelOrVersion` |
| `umeng_uapp_get_active_users_by_channel_or_version` | `umeng.uapp.getActiveUsersByChannelOrVersion` |
| `umeng_uapp_get_new_users_by_channel_or_version` | `umeng.uapp.getNewUsersByChannelOrVersion` |
| `umeng_uapp_event_param_get_value_duration_list` | `umeng.uapp.event.param.getValueDurationList` |
| `umeng_uapp_get_today_yesterday_data` | `umeng.uapp.getTodayYesterdayData` |
| `umeng_uapp_get_yesterday_data` | `umeng.uapp.getYesterdayData` |
| `umeng_uapp_get_today_data` | `umeng.uapp.getTodayData` |
| `umeng_uapp_event_get_unique_users` | `umeng.uapp.event.getUniqueUsers` |
| `umeng_uapp_get_all_app_data` | `umeng.uapp.getAllAppData` |
| `umeng_uapp_get_app_count` | `umeng.uapp.getAppCount` |
| `umeng_uapp_get_channel_data` | `umeng.uapp.getChannelData` |
| `umeng_uapp_get_version_data` | `umeng.uapp.getVersionData` |
| `umeng_uapp_event_param_get_data` | `umeng.uapp.event.param.getData` |
| `umeng_uapp_event_param_get_value_list` | `umeng.uapp.event.param.getValueList` |
| `umeng_uapp_event_get_data` | `umeng.uapp.event.getData` |
| `umeng_uapp_event_param_list` | `umeng.uapp.event.param.list` |
| `umeng_uapp_event_list` | `umeng.uapp.event.list` |
| `umeng_uapp_get_retentions` | `umeng.uapp.getRetentions` |
| `umeng_uapp_get_durations` | `umeng.uapp.getDurations` |
| `umeng_uapp_get_launches` | `umeng.uapp.getLaunches` |
| `umeng_uapp_get_active_users` | `umeng.uapp.getActiveUsers` |
| `umeng_uapp_get_new_users` | `umeng.uapp.getNewUsers` |
| `umeng_uapp_get_daily_data` | `umeng.uapp.getDailyData` |
| `umeng_uapp_get_app_list` | `umeng.uapp.getAppList` |

所有带 `appkey` 的工具都支持省略 `appkey` 并使用 `UMENG_DEFAULT_APPKEY`。

## 调用示例

```json
{
  "appkey": "你的AppKey",
  "startDate": "2026-06-01",
  "endDate": "2026-06-16",
  "periodType": "daily"
}
```

高级原始调用示例：

```json
{
  "apiName": "umeng.uapp.getDailyData",
  "namespace": "com.umeng.uapp",
  "version": 1,
  "method": "GET",
  "params": {
    "appkey": "你的AppKey",
    "date": "2026-06-16"
  }
}
```

## 友盟签名逻辑

代码在 `src/umeng-client.ts`：

1. 组装 API Path：`param2/1/{namespace}/{apiName}/{apiKey}`
2. 参数去掉空值
3. 加上 `_aop_datePattern=yyyyMMddHHmmssSSSZ`
4. 参数按 `key + value` 拼接并排序
5. 使用 `apiSecurity` 对 `apiPath + 参数串` 做 HMAC-SHA1
6. 转成大写 hex，作为 `_aop_signature`
7. 请求：`https://gateway.open.umeng.com/openapi/{apiPath}`

## Docker 使用

```bash
npm run build

docker build -t umeng-openapi-mcp-server .

docker run --rm -i \
  -e UMENG_API_KEY="你的apiKey" \
  -e UMENG_API_SECURITY="你的apiSecurity" \
  umeng-openapi-mcp-server
```

注意：MCP stdio 需要 `-i` 保持标准输入。

## 安全建议

- 不要把真实 `UMENG_API_SECURITY` 写进代码或提交到 Git。
- Agent 配置里优先通过 `env` 注入密钥。
- 不要把这个 stdio MCP Server 暴露成公网服务。
- 如果后续要做 HTTP MCP Server，需要额外加鉴权、IP 白名单和 Host 校验。

## 故障排查

### `npx github:...` 提示找不到 `dist/index.js`

确认仓库里的 `package.json` 包含：

```json
"prepare": "npm run build"
```

GitHub 直装依赖这个脚本在安装阶段生成 `dist/`。

### npm cache 权限错误

如果本机出现 `Your cache folder contains root-owned files`，可以先临时指定 cache：

```bash
npm_config_cache=/tmp/npm-cache npx -y github:devhuang0714/umeng-openapi-mcp-server --transport stdio
```

长期修复请按 npm 输出提示修正 `~/.npm` 目录所有权。

### 友盟接口返回鉴权或权限错误

检查：

- `UMENG_API_KEY` 和 `UMENG_API_SECURITY` 是否来自友盟 OpenAPI。
- 当前账号是否有目标 App 的 OpenAPI 权限。
- `appkey` 是否是 U-App 应用 ID，而不是 OpenAPI 的 `apiKey`。
