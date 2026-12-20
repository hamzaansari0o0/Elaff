// Reviews this browser has submitted that are still awaiting approval, kept in localStorage so the
// reviewer sees their own review on the page right away (flagged "awaiting approval") without
// anyone else seeing it. Entries are dropped once the review is published or rejected.

const KEY = 'elaff_my_reviews';
const listeners = new Set();
let cache = { raw: null, parsed: [] };

function read() {
  try {
    const raw = localStorage.getItem(KEY) || '[]';
    if (raw !== cache.raw) cache = { raw, parsed: JSON.parse(raw) };
  } catch {
    cache = { raw: '[]', parsed: [] };
  }
  return cache.parsed;
}

function write(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 5)));
  } catch {
    // storage blocked — the review is still saved on the server
  }
  listeners.forEach((l) => l());
}

export const EMPTY = [];
export const getServerSnapshot = () => EMPTY;
export const getSnapshot = () => read();

export function subscribe(listener) {
  listeners.add(listener);
  const onStorage = (e) => e.key === KEY && listener();
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function addMyReview(review) {
  write([review, ...read().filter((r) => r.id !== review.id)]);
}

export function removeMyReviews(ids) {
  const drop = new Set(ids);
  write(read().filter((r) => !drop.has(r.id)));
}
