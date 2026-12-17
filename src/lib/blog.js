// Reads the blog articles from content/blog. Server-only (uses the file system).
// The parsing itself lives in lib/blogParse.js.
// (Imports carry a ".js" extension so Node's test runner can load this file.)
import { cache } from 'react';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseArticle } from './blogParse.js';

const BLOG_DIR = path.join(process.cwd(), 'content', 'blog');

// Newest first. Articles published on the same day go by their "order" number
// (lowest first, articles without one last), then to the later update, then to
// the slug, so the order never changes between builds.
export function newestFirst(a, b) {
  return (
    b.date.localeCompare(a.date) ||
    (a.order ?? Infinity) - (b.order ?? Infinity) ||
    b.updated.localeCompare(a.updated) ||
    a.slug.localeCompare(b.slug)
  );
}

// A folder that cannot be read throws instead of yielding an empty blog: pages
// regenerate in the background, and an empty result would quietly replace good
// pages with a blog that has no articles.
export function loadArticles(dir) {
  return readdirSync(dir)
    .filter((name) => name.endsWith('.md'))
    .map((name) => parseArticle(readFileSync(path.join(dir, name), 'utf8'), name))
    .sort(newestFirst);
}

// The newest articles that name this collection in their front matter: the
// "Buying guides" row on a collection page. `articles` is already newest first.
export function articlesForCollection(articles, collectionSlug, limit = 3) {
  return articles.filter((article) => article.collections.includes(collectionSlug)).slice(0, limit);
}

// The guides for a product page: those that name the product itself come first, then
// those that cover one of its collections, newest first within each group.
export function articlesForProduct(articles, productSlug, collectionSlugs = [], limit = 3) {
  const namesProduct = (article) => article.products.includes(productSlug);
  const named = articles.filter(namesProduct);
  const byCollection = articles.filter(
    (article) => !namesProduct(article) && article.collections.some((slug) => collectionSlugs.includes(slug))
  );
  return [...named, ...byCollection].slice(0, limit);
}

// In production the articles ship inside the deployment and cannot change while it runs,
// so they are read once per server instance instead of on every page request (collection
// and product pages render on demand, and the blog keeps growing). In development they are
// read per request, so an edited article shows on the next refresh. A failed read is not
// remembered, so the next request tries again.
let loadedOnce = null;
function readArticles() {
  if (process.env.NODE_ENV !== 'production') return loadArticles(BLOG_DIR);
  loadedOnce ??= loadArticles(BLOG_DIR);
  return loadedOnce;
}

export const getAllArticles = cache(readArticles);

// For pages where the guides are an extra: a problem reading the articles must never take
// the page down with it. `select` picks the guides to show from the full list.
export function safeGuides(select, getArticles = getAllArticles) {
  try {
    return select(getArticles());
  } catch (error) {
    console.error('Could not load the buying guides:', error);
    return [];
  }
}

export async function getArticleBySlug(slug) {
  return getAllArticles().find((article) => article.slug === slug) ?? null;
}
