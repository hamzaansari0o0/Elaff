import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import nextConfigModule from 'next/dist/server/config.js';

// Pages that read content/blog while the site is running (they regenerate in the
// background) only find the articles on the host if Next ships those files with the
// route. Load next.config.mjs the way the Next server does and check each route lists
// the folder, so removing a line cannot quietly empty the blog or its links.
const projectRoot = fileURLToPath(new URL('../../', import.meta.url));
const config = await nextConfigModule.default('phase-production-server', projectRoot);

const ROUTES_THAT_READ_ARTICLES = ['/blog', '/blog/*', '/collection/*', '/product/*', '/sitemap.xml'];

test('every route that reads content/blog at runtime ships the articles with it', () => {
  const includes = config.outputFileTracingIncludes ?? {};
  for (const route of ROUTES_THAT_READ_ARTICLES) {
    assert.ok(
      (includes[route] ?? []).includes('./content/blog/**/*'),
      `${route} does not include ./content/blog/**/* in outputFileTracingIncludes (next.config.mjs)`
    );
  }
});
