// Browser-side helper: gathers the facts about the visit that the server cannot see
// (page, referrer, campaign tags, language, timezone, screen) so they can be saved with a lead.
// Never throws — a failure here must not stop an inquiry from being sent.

import { getVisitorId } from '@/lib/analytics';
import { isKnownCountry } from '@/lib/phone.mjs';

const TOUCH_KEY = 'elaff_first_touch';
const UTM_KEYS = ['source', 'medium', 'campaign', 'term', 'content'];

function readUtm() {
  const params = new URLSearchParams(window.location.search);
  const utm = {};
  for (const key of UTM_KEYS) {
    const v = params.get(`utm_${key}`);
    if (v) utm[key] = v;
  }
  return utm;
}

// Called on every storefront navigation. The first page of a session is where the visitor
// really came from (ad, search, social), so it is kept until they submit a form.
export function rememberFirstTouch() {
  try {
    if (sessionStorage.getItem(TOUCH_KEY)) return;
    sessionStorage.setItem(
      TOUCH_KEY,
      JSON.stringify({ utm: readUtm(), referrer: document.referrer || '', landingUrl: window.location.href })
    );
  } catch {
    // storage blocked — fall back to the current page only
  }
}

export function collectClientContext() {
  try {
    let touch = {};
    try {
      touch = JSON.parse(sessionStorage.getItem(TOUCH_KEY) || '{}') || {};
    } catch {
      touch = {};
    }
    const utm = Object.keys(readUtm()).length ? readUtm() : touch.utm || {};
    return {
      pageUrl: window.location.href,
      referrer: touch.referrer ?? document.referrer ?? '',
      utm,
      language: navigator.language || '',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || '',
      screen: `${window.screen.width}x${window.screen.height}`,
      visitorId: getVisitorId(),
    };
  } catch {
    return {};
  }
}

// Best guess of the visitor's country from their browser language (e.g. "en-AE" -> "AE"),
// used to pre-select the phone country code. Returns '' when the browser gives no region.
export function detectCountry() {
  try {
    for (const lang of navigator.languages || [navigator.language]) {
      const region = new Intl.Locale(lang).maximize().region;
      if (region && lang.includes('-') && isKnownCountry(region)) return region;
    }
  } catch {
    // ignore
  }
  return '';
}
