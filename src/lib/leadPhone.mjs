import { validatePhone, parseInternational } from './phone.mjs';

/**
 * Turns the phone fields of a submitted form into what gets stored.
 * - Form sent `phoneCountry` (country-code picker): the number must be valid for it.
 * - Otherwise the text is kept as typed, tidied only if it is already a valid +international number.
 * Returns { ok: true, fields } or { ok: false, error }.
 */
export function normalizeLeadPhone(body) {
  const raw = String(body?.phone || '').trim().slice(0, 40);

  if (body?.phoneCountry) {
    const result = validatePhone(body.phoneCountry, body.phone);
    if (!result.ok) return { ok: false, error: result.error };
    return {
      ok: true,
      fields: { phone: result.international, phoneE164: result.e164, phoneCountry: result.country, phoneDialCode: result.dial },
    };
  }

  const parsed = raw ? parseInternational(raw) : null;
  if (parsed) {
    return {
      ok: true,
      fields: { phone: parsed.international, phoneE164: parsed.e164, phoneCountry: parsed.country, phoneDialCode: parsed.dial },
    };
  }
  return { ok: true, fields: { phone: raw, phoneE164: '', phoneCountry: '', phoneDialCode: '' } };
}
