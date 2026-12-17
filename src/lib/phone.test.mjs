import test from 'node:test';
import assert from 'node:assert/strict';
import { validatePhone, parseInternational, getCountryOptions } from './phone.mjs';

test('accepts a valid national number and returns E.164', () => {
  const r = validatePhone('CN', '182 1944 1950');
  assert.equal(r.ok, true);
  assert.equal(r.e164, '+8618219441950');
  assert.equal(r.dial, '+86');
});

test('rejects a number that is not valid for the chosen country', () => {
  assert.equal(validatePhone('US', '123').ok, false);
  assert.equal(validatePhone('PK', 'abc').ok, false);
});

test('rejects an unknown country or empty number', () => {
  assert.equal(validatePhone('ZZ', '2025550123').ok, false);
  assert.equal(validatePhone('US', '').ok, false);
});

test('parseInternational reads a full + number', () => {
  const r = parseInternational('+971 50 123 4567');
  assert.equal(r.country, 'AE');
  assert.equal(parseInternational('0501234567'), null);
});

test('country options carry a name and dial code', () => {
  const pk = getCountryOptions().find((c) => c.iso === 'PK');
  assert.equal(pk.dial, '+92');
  assert.match(pk.name, /Pakistan/);
});
