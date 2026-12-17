import { describe, test, before, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { loadArticles, newestFirst, articlesForCollection, articlesForProduct, safeGuides } from './blog.js';

describe('articlesForProduct', () => {
  const entry = (slug, products, collections) => ({ slug, products, collections });
  const list = [
    entry('a', [], ['frozen-foods']),
    entry('b', ['frozen-mangoes'], ['frozen-foods', 'fresh-fruits']),
    entry('c', [], ['seafood']),
    entry('d', ['frozen-mangoes'], []),
    entry('e', [], ['frozen-foods']),
    entry('f', [], ['frozen-foods']),
  ];

  test('guides that name the product come first, then guides that cover its collections', () => {
    assert.deepEqual(articlesForProduct(list, 'frozen-mangoes', ['frozen-foods']).map((item) => item.slug), ['b', 'd', 'a']);
  });

  test('stops at the limit and never repeats a guide', () => {
    const slugs = articlesForProduct(list, 'frozen-mangoes', ['frozen-foods', 'fresh-fruits'], 5).map((item) => item.slug);
    assert.deepEqual(slugs, ['b', 'd', 'a', 'e', 'f']);
    assert.equal(new Set(slugs).size, slugs.length);
  });

  test('a product with no guide and no matching collection gets none', () => {
    assert.deepEqual(articlesForProduct(list, 'unknown-product', ['personal-care']), []);
    assert.deepEqual(articlesForProduct(list, 'unknown-product'), []);
    assert.deepEqual(articlesForProduct([], 'frozen-mangoes', ['frozen-foods']), []);
  });
});

describe('safeGuides', () => {
  test('returns what the selector picks from the articles', () => {
    assert.deepEqual(safeGuides((articles) => articles.slice(0, 1), () => ['x', 'y']), ['x']);
  });

  test('turns a failed read into no guides instead of an error, and says so in the log', () => {
    const log = mock.method(console, 'error', () => {});
    try {
      const guides = safeGuides(
        (articles) => articles,
        () => {
          throw new Error('folder missing');
        }
      );
      assert.deepEqual(guides, []);
      assert.equal(log.mock.callCount(), 1);
    } finally {
      log.mock.restore();
    }
  });
});

describe('articlesForCollection', () => {
  const entry = (slug, collections) => ({ slug, collections });
  const list = [
    entry('a', ['frozen-foods', 'seafood']),
    entry('b', ['cooking-oil']),
    entry('c', ['frozen-foods']),
    entry('d', []),
    entry('e', ['frozen-foods']),
    entry('f', ['frozen-foods']),
  ];

  test('keeps only the articles that name the collection, in the order given', () => {
    assert.deepEqual(articlesForCollection(list, 'seafood').map((item) => item.slug), ['a']);
    assert.deepEqual(articlesForCollection(list, 'cooking-oil').map((item) => item.slug), ['b']);
  });

  test('stops at the limit (three by default) and keeps the first ones', () => {
    assert.deepEqual(articlesForCollection(list, 'frozen-foods').map((item) => item.slug), ['a', 'c', 'e']);
    assert.deepEqual(articlesForCollection(list, 'frozen-foods', 2).map((item) => item.slug), ['a', 'c']);
  });

  test('returns nothing for a collection no article names, or for an empty list', () => {
    assert.deepEqual(articlesForCollection(list, 'personal-care-household-cleaning'), []);
    assert.deepEqual(articlesForCollection([], 'frozen-foods'), []);
  });
});

describe('newestFirst', () => {
  const entry = (overrides) => ({ date: '2026-01-01', updated: '2026-01-01', order: null, slug: 'x', ...overrides });

  test('the slug settles a full tie, whatever order the files were read in', () => {
    const first = entry({ slug: 'a' });
    const second = entry({ slug: 'b' });
    assert.deepEqual([second, first].sort(newestFirst).map((item) => item.slug), ['a', 'b']);
    assert.deepEqual([first, second].sort(newestFirst).map((item) => item.slug), ['a', 'b']);
  });

  test('a lower "order" beats a later update on the same day, and a missing one comes last', () => {
    const ordered = entry({ slug: 'z', order: 5 });
    const later = entry({ slug: 'a', updated: '2026-01-09' });
    assert.deepEqual([later, ordered].sort(newestFirst).map((item) => item.slug), ['z', 'a']);
  });
});

const article = ({ date, updated = date, title = 'T', order }) =>
  `---\ntitle: ${title}\ndescription: d\nkeyword: k\ndate: ${date}\nupdated: ${updated}\n${order ? `order: ${order}\n` : ''}---\nLead paragraph.\n`;

describe('loadArticles', () => {
  let dir;
  before(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'blog-test-'));
    writeFileSync(path.join(dir, 'old.md'), article({ date: '2026-01-01' }));
    writeFileSync(path.join(dir, 'newest.md'), article({ date: '2026-03-01' }));
    writeFileSync(path.join(dir, 'b-tie.md'), article({ date: '2026-02-01', updated: '2026-02-05' }));
    writeFileSync(path.join(dir, 'a-tie.md'), article({ date: '2026-02-01', updated: '2026-02-05' }));
    writeFileSync(path.join(dir, 'tie-updated-later.md'), article({ date: '2026-02-01', updated: '2026-02-09' }));
    writeFileSync(path.join(dir, 'ordered-second.md'), article({ date: '2026-02-01', order: 2 }));
    writeFileSync(path.join(dir, 'ordered-first.md'), article({ date: '2026-02-01', order: 1 }));
    writeFileSync(path.join(dir, 'README.txt'), 'not an article');
  });
  after(() => rmSync(dir, { recursive: true, force: true }));

  test('lists the markdown files newest first; on the same day an "order" number comes first, then the later update, then the slug', () => {
    assert.deepEqual(
      loadArticles(dir).map((entry) => entry.slug),
      ['newest', 'ordered-first', 'ordered-second', 'tie-updated-later', 'a-tie', 'b-tie', 'old']
    );
  });

  test('ignores files that are not markdown', () => {
    assert.ok(!loadArticles(dir).some((entry) => entry.slug.includes('README')));
  });

  test('a folder that is missing is an error, not an empty blog', () => {
    assert.throws(() => loadArticles(path.join(dir, 'nope')), /nope/);
  });

  test('a broken article stops the load and names its file', () => {
    const broken = mkdtempSync(path.join(tmpdir(), 'blog-test-'));
    try {
      writeFileSync(path.join(broken, 'bad-one.md'), '---\ntitle: Only a title\n---\nText.');
      assert.throws(() => loadArticles(broken), /bad-one\.md/);
    } finally {
      rmSync(broken, { recursive: true, force: true });
    }
  });
});
