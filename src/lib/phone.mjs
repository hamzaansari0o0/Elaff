import { getCountries, getCountryCallingCode, parsePhoneNumberFromString } from 'libphonenumber-js/min';

// Phone helpers shared by the storefront forms (country picker + live validation)
// and the inquiries API (authoritative validation). One source of truth for
// "is this a real number for this country".

let cachedOptions = null;

/** Every country libphonenumber knows, as { iso, name, dial }, sorted by name. */
export function getCountryOptions() {
  if (cachedOptions) return cachedOptions;
  let names = null;
  try {
    names = new Intl.DisplayNames(['en'], { type: 'region' });
  } catch {
    names = null;
  }
  cachedOptions = getCountries()
    .map((iso) => ({
      iso,
      name: (names && names.of(iso)) || iso,
      dial: `+${getCountryCallingCode(iso)}`,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return cachedOptions;
}

export function isKnownCountry(iso) {
  return typeof iso === 'string' && getCountries().includes(iso);
}

/**
 * Validate a national number for a country.
 * Returns { ok: true, e164, international, country, dial } or { ok: false, error }.
 */
export function validatePhone(iso, national) {
  if (!isKnownCountry(iso)) return { ok: false, error: 'Please choose a valid country code.' };
  const raw = String(national || '').trim();
  if (!raw) return { ok: false, error: 'Please enter your phone number.' };
  if (!/^[\d\s().\-+]+$/.test(raw)) return { ok: false, error: 'Phone number can only contain digits.' };

  const parsed = parsePhoneNumberFromString(raw, iso);
  if (!parsed || !parsed.isValid()) {
    return { ok: false, error: `Enter a valid phone number for ${getCountryName(iso)}.` };
  }
  return {
    ok: true,
    e164: parsed.number,
    international: parsed.formatInternational(),
    country: parsed.country || iso,
    dial: `+${parsed.countryCallingCode}`,
  };
}

/** Parse a full international number such as "+86 182 1944 1950" (no separate country). */
export function parseInternational(value) {
  const raw = String(value || '').trim();
  if (!raw.startsWith('+')) return null;
  const parsed = parsePhoneNumberFromString(raw);
  if (!parsed || !parsed.isValid()) return null;
  return {
    e164: parsed.number,
    international: parsed.formatInternational(),
    country: parsed.country || '',
    dial: `+${parsed.countryCallingCode}`,
  };
}

export function getCountryName(iso) {
  return getCountryOptions().find((c) => c.iso === iso)?.name || iso;
}
