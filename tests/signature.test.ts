import { describe, expect, it } from 'vitest';
import { createHmac } from 'node:crypto';
import { UmengClient } from '../src/umeng-client.js';

describe('UmengClient signature', () => {
  it('generates uppercase HMAC-SHA1 signature with sorted key-value fragments', () => {
    const client = new UmengClient({
      apiKey: 'api-key-demo',
      apiSecurity: 'api-security-demo'
    });

    const apiPath = 'param2/1/com.umeng.uapp/umeng.uapp.getDailyData/api-key-demo';
    const params = {
      appkey: 'app-demo',
      date: '2026-06-16',
      _aop_datePattern: 'yyyyMMddHHmmssSSSZ'
    };

    const stringToSign =
      apiPath +
      ['_aop_datePatternyyyyMMddHHmmssSSSZ', 'appkeyapp-demo', 'date2026-06-16']
        .sort()
        .join('');

    const expected = createHmac('sha1', 'api-security-demo')
      .update(stringToSign, 'utf8')
      .digest('hex')
      .toUpperCase();

    expect(client.sign(apiPath, params)).toBe(expected);
  });
});
