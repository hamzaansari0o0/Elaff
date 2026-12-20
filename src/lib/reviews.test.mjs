import test from 'node:test';
import assert from 'node:assert/strict';
import { validateReviewInput, summarize, toPublicReview, isReviewImageUrl, sniffImageType } from './reviews.mjs';

const good = {
  rating: 5, name: 'Ahmed Khan', email: 'Ahmed@Example.com', company: 'Khan Traders', country: 'ae',
  title: 'Smooth shipment', comment: 'Our first container arrived on time and matched the sample we approved.',
};
const IMG = 'https://res.cloudinary.com/demo/image/upload/v1/elaff-reviews/abc.jpg';

test('accepts a good review and normalises it', () => {
  const r = validateReviewInput(good, { cloudName: 'demo' });
  assert.equal(r.ok, true);
  assert.equal(r.data.email, 'ahmed@example.com');
  assert.equal(r.data.country, 'AE');
});

test('rejects bad rating, short comment and links', () => {
  assert.equal(validateReviewInput({ ...good, rating: 0 }).field, 'rating');
  assert.equal(validateReviewInput({ ...good, rating: 4.5 }).field, 'rating');
  assert.equal(validateReviewInput({ ...good, comment: 'too short' }).field, 'comment');
  assert.equal(validateReviewInput({ ...good, comment: 'Great service, visit www.cheap-seo.xyz now ok' }).field, 'comment');
  assert.equal(validateReviewInput({ ...good, email: 'nope' }).field, 'email');
  assert.equal(validateReviewInput({ ...good, country: 'ZZ' }).field, 'country');
});

test('honeypot marks a submission as spam', () => {
  assert.equal(validateReviewInput({ ...good, website: 'http://x.com' }).spam, true);
});

test('only our own review images are accepted, max three', () => {
  assert.equal(validateReviewInput({ ...good, images: [IMG] }, { cloudName: 'demo' }).ok, true);
  assert.equal(validateReviewInput({ ...good, images: ['https://evil.com/a.jpg'] }, { cloudName: 'demo' }).field, 'images');
  assert.equal(validateReviewInput({ ...good, images: [IMG, IMG + '1', IMG + '2', IMG + '3'] }, { cloudName: 'demo' }).field, 'images');
  assert.equal(isReviewImageUrl('https://res.cloudinary.com/demo/image/upload/v1/elaff-products/a.jpg', 'demo'), false);
});

test('summarize computes average and distribution from real counts only', () => {
  assert.deepEqual(summarize({}).count, 0);
  assert.equal(summarize({}).average, 0);
  const s = summarize({ 5: 3, 4: 1 });
  assert.equal(s.count, 4);
  assert.equal(s.average, 4.8);
  assert.equal(s.distribution[0].percent, 75);
});

test('public shape hides private fields', () => {
  const p = toPublicReview({ _id: 'x1', name: 'A', email: 'a@b.com', rating: 5, comment: 'c', createdAt: new Date(), context: { ipAddress: '1.1.1.1' }, status: 'approved' });
  assert.equal(p.email, undefined);
  assert.equal(p.context, undefined);
  assert.equal(p.status, undefined);
});

test('sniffs real image types', () => {
  assert.equal(sniffImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])), 'image/jpeg');
  assert.equal(sniffImageType(new Uint8Array(12)), null);
});
