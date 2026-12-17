import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLeadContext, parseOs } from './leadContext.mjs';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';

test('parseOs recognises common platforms', () => {
  assert.equal(parseOs(UA), 'Windows');
  assert.equal(parseOs('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'), 'iOS');
  assert.equal(parseOs('Mozilla/5.0 (Linux; Android 14; Pixel 8)'), 'Android');
});

test('builds context from headers and client data', () => {
  const headers = new Headers({
    'user-agent': UA,
    'x-forwarded-for': '203.0.113.9, 10.0.0.1',
    'x-vercel-ip-country': 'ae',
    host: 'elafftradingco.com',
  });
  const ctx = buildLeadContext(headers, {
    pageUrl: 'https://elafftradingco.com/',
    referrer: 'https://www.google.com/',
    utm: { source: 'g', evil: 'x' },
    screen: '1920x1080',
    timezone: 'Asia/Dubai',
  });
  assert.equal(ctx.ipAddress, '203.0.113.9');
  assert.equal(ctx.ipCountry, 'AE');
  assert.equal(ctx.browser, 'Chrome');
  assert.equal(ctx.os, 'Windows');
  assert.equal(ctx.trafficSource, 'google');
  assert.deepEqual(ctx.utm, { source: 'g' });
  assert.equal(ctx.screen, '1920x1080');
});

test('drops unsafe urls and tolerates missing client data', () => {
  const ctx = buildLeadContext(new Headers({ 'user-agent': UA }), { pageUrl: 'javascript:alert(1)' });
  assert.equal(ctx.pageUrl, '');
  assert.equal(ctx.trafficSource, 'direct');
  assert.doesNotThrow(() => buildLeadContext(new Headers(), undefined));
});
