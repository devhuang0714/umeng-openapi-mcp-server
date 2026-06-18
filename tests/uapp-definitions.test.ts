import { describe, expect, it } from 'vitest';
import { UAPP_API_DEFINITIONS } from '../src/uapp-api-definitions.js';

describe('U-App API definitions', () => {
  it('covers every official com.umeng.uapp API exposed in the Umeng OpenAPI nav', () => {
    expect(UAPP_API_DEFINITIONS).toHaveLength(28);

    expect(UAPP_API_DEFINITIONS.map(api => api.apiName)).toEqual([
      'umeng.uapp.createApp',
      'umeng.uapp.getNewAccounts',
      'umeng.uapp.getActiveAccounts',
      'umeng.uapp.event.create',
      'umeng.uapp.getLaunchesByChannelOrVersion',
      'umeng.uapp.getActiveUsersByChannelOrVersion',
      'umeng.uapp.getNewUsersByChannelOrVersion',
      'umeng.uapp.event.param.getValueDurationList',
      'umeng.uapp.getTodayYesterdayData',
      'umeng.uapp.getYesterdayData',
      'umeng.uapp.getTodayData',
      'umeng.uapp.event.getUniqueUsers',
      'umeng.uapp.getAllAppData',
      'umeng.uapp.getAppCount',
      'umeng.uapp.getChannelData',
      'umeng.uapp.getVersionData',
      'umeng.uapp.event.param.getData',
      'umeng.uapp.event.param.getValueList',
      'umeng.uapp.event.getData',
      'umeng.uapp.event.param.list',
      'umeng.uapp.event.list',
      'umeng.uapp.getRetentions',
      'umeng.uapp.getDurations',
      'umeng.uapp.getLaunches',
      'umeng.uapp.getActiveUsers',
      'umeng.uapp.getNewUsers',
      'umeng.uapp.getDailyData',
      'umeng.uapp.getAppList'
    ]);
  });

  it('uses unique MCP tool names and official API names', () => {
    const apiNames = UAPP_API_DEFINITIONS.map(api => api.apiName);
    const toolNames = UAPP_API_DEFINITIONS.map(api => api.toolName);

    expect(new Set(apiNames).size).toBe(apiNames.length);
    expect(new Set(toolNames).size).toBe(toolNames.length);
  });
});
