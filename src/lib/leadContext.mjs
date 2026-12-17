import { parseUserAgent, classifySource } from './analyticsMetrics.mjs';

// Everything we can learn about a lead beyond what they typed, collected when an
// inquiry is submitted: network/device facts come from the request itself, page
// and campaign facts from a small "client" object the browser sends along.

const clip = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

export function parseOs(ua = '') {
  const s = String(ua || '');
  if (/windows/i.test(s)) return 'Windows';
  if (/android/i.test(s)) return 'Android';
  if (/iphone|ipad|ipod/i.test(s)) return 'iOS';
  if (/mac os x|macintosh/i.test(s)) return 'macOS';
  if (/cros/i.test(s)) return 'ChromeOS';
  if (/linux/i.test(s)) return 'Linux';
  return 'Unknown';
}

function firstIp(headers) {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim().slice(0, 64);
  return clip(headers.get('x-real-ip') || headers.get('cf-connecting-ip') || '', 64);
}

function safeUrl(value) {
  const s = clip(value, 500);
  if (!s) return '';
  try {
    const u = new URL(s);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : '';
  } catch {
    return '';
  }
}

function decode(value) {
  try {
    return decodeURIComponent(value || '');
  } catch {
    return value || '';
  }
}

const UTM_KEYS = ['source', 'medium', 'campaign', 'term', 'content'];

/**
 * @param {Headers} headers request headers
 * @param {object} client  untrusted object posted by the browser (may be undefined)
 */
export function buildLeadContext(headers, client = {}) {
  const c = client && typeof client === 'object' && !Array.isArray(client) ? client : {};
  const userAgent = clip(headers.get('user-agent') || '', 400);
  const ua = parseUserAgent(userAgent);
  const referrer = safeUrl(c.referrer);
  const siteHost = headers.get('host') || '';

  const utm = {};
  if (c.utm && typeof c.utm === 'object') {
    for (const key of UTM_KEYS) {
      const v = clip(c.utm[key], 120);
      if (v) utm[key] = v;
    }
  }

  const screen = clip(c.screen, 20);
  const geoCountry = (headers.get('x-vercel-ip-country') || headers.get('cf-ipcountry') || '')
    .slice(0, 2)
    .toUpperCase();

  return {
    ipAddress: firstIp(headers),
    ipCountry: /^[A-Z]{2}$/.test(geoCountry) ? geoCountry : '',
    ipCity: clip(decode(headers.get('x-vercel-ip-city')), 80),
    device: ua.device,
    browser: ua.browser,
    os: parseOs(userAgent),
    userAgent,
    language: clip(c.language, 20),
    timezone: clip(c.timezone, 60),
    screen: /^\d{2,5}x\d{2,5}$/.test(screen) ? screen : '',
    pageUrl: safeUrl(c.pageUrl),
    referrer,
    trafficSource: classifySource(referrer, siteHost),
    utm,
    visitorId: /^[A-Za-z0-9-]{8,64}$/.test(c.visitorId || '') ? c.visitorId : '',
  };
}
