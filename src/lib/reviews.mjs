import { isKnownCountry } from './phone.mjs';

export const PAGE_SIZE = 10;
export const MAX_IMAGES = 3;
export const MIN_COMMENT = 20;
export const MAX_COMMENT = 1500;
export const REVIEW_IMAGE_FOLDER = 'elaff-reviews';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Links in a review are almost always spam, so the form rejects them outright.
const LINK_RE = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|ru|cn|xyz|top|info|biz|shop|site)\b)/i;

const clean = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

/** True only for images we uploaded ourselves through /api/reviews/upload. */
export function isReviewImageUrl(url, cloudName) {
  if (typeof url !== 'string' || !cloudName) return false;
  try {
    const u = new URL(url);
    return (
      u.protocol === 'https:' &&
      u.hostname === 'res.cloudinary.com' &&
      u.pathname.startsWith(`/${cloudName}/image/upload/`) &&
      u.pathname.includes(`/${REVIEW_IMAGE_FOLDER}/`)
    );
  } catch {
    return false;
  }
}

/**
 * Validates a submitted review.
 * Returns { ok: true, data } | { ok: false, error, field } | { ok: false, spam: true } (honeypot hit).
 */
export function validateReviewInput(body, { cloudName } = {}) {
  const b = body && typeof body === 'object' ? body : {};
  if (typeof b.website === 'string' && b.website.trim()) return { ok: false, spam: true };

  const rating = Number(b.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { ok: false, field: 'rating', error: 'Please choose a star rating from 1 to 5.' };
  }

  const name = clean(b.name, 60);
  if (name.length < 2) return { ok: false, field: 'name', error: 'Please enter your name.' };
  if (LINK_RE.test(name)) return { ok: false, field: 'name', error: 'Please enter your real name.' };

  const email = clean(b.email, 120).toLowerCase();
  if (!EMAIL_RE.test(email)) return { ok: false, field: 'email', error: 'Please enter a valid email address.' };

  const company = clean(b.company, 80);
  if (company && LINK_RE.test(company)) return { ok: false, field: 'company', error: 'Company name cannot contain links.' };

  const country = typeof b.country === 'string' && b.country ? b.country.toUpperCase() : '';
  if (country && !isKnownCountry(country)) return { ok: false, field: 'country', error: 'Please choose a valid country.' };

  const title = clean(b.title, 80);
  if (title && LINK_RE.test(title)) return { ok: false, field: 'title', error: 'Links are not allowed in reviews.' };

  const comment = (typeof b.comment === 'string' ? b.comment : '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (comment.length < MIN_COMMENT) {
    return { ok: false, field: 'comment', error: `Please write at least ${MIN_COMMENT} characters about your experience.` };
  }
  if (comment.length > MAX_COMMENT) {
    return { ok: false, field: 'comment', error: `Reviews can be up to ${MAX_COMMENT} characters.` };
  }
  if (LINK_RE.test(comment)) return { ok: false, field: 'comment', error: 'Links are not allowed in reviews.' };

  const rawImages = Array.isArray(b.images) ? b.images : [];
  if (rawImages.length > MAX_IMAGES) {
    return { ok: false, field: 'images', error: `You can attach up to ${MAX_IMAGES} photos.` };
  }
  const images = [...new Set(rawImages)];
  if (!images.every((url) => isReviewImageUrl(url, cloudName))) {
    return { ok: false, field: 'images', error: 'One of the photos could not be verified. Please upload it again.' };
  }

  return { ok: true, data: { rating, name, email, company, country, title, comment, images } };
}

/** counts: { 1: n, 2: n, ... 5: n } -> { count, average, distribution: [{ stars, count, percent }] (5 → 1) } */
export function summarize(counts = {}) {
  const get = (s) => Number(counts[s]) || 0;
  const count = [1, 2, 3, 4, 5].reduce((sum, s) => sum + get(s), 0);
  const total = [1, 2, 3, 4, 5].reduce((sum, s) => sum + s * get(s), 0);
  return {
    count,
    average: count ? Math.round((total / count) * 10) / 10 : 0,
    distribution: [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      count: get(stars),
      percent: count ? Math.round((get(stars) / count) * 100) : 0,
    })),
  };
}

/** What the public site may see — never email, context or moderation fields. */
export function toPublicReview(doc) {
  const d = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: String(d._id),
    name: d.name,
    company: d.company || '',
    country: d.country || '',
    rating: d.rating,
    title: d.title || '',
    comment: d.comment,
    images: d.images || [],
    verified: Boolean(d.verified),
    ownerReply: d.ownerReply?.text ? { text: d.ownerReply.text, repliedAt: d.ownerReply.repliedAt || null } : null,
    createdAt: new Date(d.createdAt).toISOString(),
  };
}

/** Sniffs the real file type from its first bytes — the browser-supplied MIME type is not trusted. */
export function sniffImageType(bytes) {
  if (!bytes || bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
  const riff = String.fromCharCode(...bytes.slice(0, 4));
  const webp = String.fromCharCode(...bytes.slice(8, 12));
  if (riff === 'RIFF' && webp === 'WEBP') return 'image/webp';
  return null;
}
