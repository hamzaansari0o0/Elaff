import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeLeadPhone } from './leadPhone.mjs';

test('validates against the chosen country and stores E.164', () => {
  const r = normalizeLeadPhone({ phone: '050 123 4567', phoneCountry: 'AE' });
  assert.equal(r.ok, true);
  assert.equal(r.fields.phoneE164, '+971501234567');
  assert.equal(r.fields.phoneCountry, 'AE');
});

test('rejects an invalid number when a country was chosen', () => {
  assert.equal(normalizeLeadPhone({ phone: '12', phoneCountry: 'US' }).ok, false);
  assert.equal(normalizeLeadPhone({ phone: '', phoneCountry: 'US' }).ok, false);
});

test('keeps free text when no country was sent', () => {
  const r = normalizeLeadPhone({ phone: '  call me after 5  ' });
  assert.equal(r.ok, true);
  assert.equal(r.fields.phone, 'call me after 5');
  assert.equal(r.fields.phoneE164, '');
});

test('tidies a valid +international number without a country', () => {
  const r = normalizeLeadPhone({ phone: '+86 18219441950' });
  assert.equal(r.fields.phoneCountry, 'CN');
});

test('empty phone without a country is fine', () => {
  assert.deepEqual(normalizeLeadPhone({}).fields.phone, '');
});
