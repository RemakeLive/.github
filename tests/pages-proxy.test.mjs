import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../cloudflare/pages-proxy/worker.mjs';

const base = 'https://remakelive.stream';
const request = (path, options) => worker.fetch(new Request(base + path, options));

test('the homepage and old Studio pages preserve parameters and nested paths', async () => {
  for (const [path, target, status] of [
    ['/?locale=es', '/studio/?locale=es', 302],
    ['/TikTools-app', '/studio/', 308],
    ['/TikTools-app/demo/?locale=es&route=%2Ffeed', '/studio/demo/?locale=es&route=%2Ffeed', 308],
    ['/remakelive-studio', '/studio/', 308],
    ['/remakelive-studio/', '/studio/', 308],
    ['/remakelive-studio/app/overlay.html?q=a%2Fb', '/studio/app/overlay.html?q=a%2Fb', 308],
    ['/remakelive-studio/en/user/live/feed.html', '/studio/en/user/live/feed.html', 308],
    ['/remakelive-studio/demo?locale=es', '/studio/demo?locale=es', 308],
    ['/remakelive-studio/sitemap.xml', '/studio/sitemap.xml', 308],
  ]) {
    const res = await request(path);
    assert.equal(res.status, status);
    assert.equal(res.headers.get('location'), base + target);
  }
});

test('robots advertises the public sitemap on GET and supports HEAD', async () => {
  const res = await request('/robots.txt');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /^text\/plain/);
  assert.equal(await res.text(), 'User-agent: *\nAllow: /\nSitemap: ' + base + '/studio/sitemap.xml\n');
  assert.equal((await request('/robots.txt', { method: 'HEAD' })).body, null);
});

test('old update clients receive the manifest without a redirect or private headers', async t => {
  const upstream = t.mock.method(globalThis, 'fetch', async () =>
    new Response('{}', { headers: { 'set-cookie': 'upstream=1' } }));
  const res = await request('/TikTools-app/updates/stable.json?v=1', {
    headers: { cookie: 'visitor=1', authorization: 'test', 'if-none-match': '"etag"' },
  });
  assert.equal(res.status, 200);
  assert.equal(await res.text(), '{}');
  assert.equal(res.headers.get('set-cookie'), null);
  const [url, options] = upstream.mock.calls[0].arguments;
  assert.equal(url.href, 'https://remakelive.github.io/TikTools-app/updates/stable.json?v=1');
  assert.deepEqual(Object.fromEntries(options.headers), { 'if-none-match': '"etag"' });
});

test('project redirects stay on the public domain', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, {
    status: 301, headers: { location: '/stage-engine/playground/' },
  }));
  const res = await request('/stage-engine/playground');
  assert.equal(res.headers.get('location'), base + '/stage-engine/playground/');
});

test('unknown projects and write methods remain unavailable', async () => {
  assert.equal((await request('/TikTools-app-other/')).status, 404);
  assert.equal((await request('/robots.txt', { method: 'POST' })).status, 405);
});

test('open tabs and cached documents still load the matching legacy build', async t => {
  const upstream = t.mock.method(globalThis, 'fetch', async url => new Response(url.pathname));
  for (const file of ['demo/assets/index-v1.js', 'app/assets/a.css', 'landing/a.bin', 'es/index.json', 'hashmap.json']) {
    const path = '/TikTools-app/' + file;
    const response = await request(path + '?v=1');
    assert.equal(response.status, 200);
    assert.equal(await response.text(), path);
    assert.equal(upstream.mock.calls.at(-1).arguments[0].href, 'https://remakelive.github.io' + path + '?v=1');
  }
  for (const file of ['es/index.html', 'sitemap.xml', 'site-manifest.app.json', 'api/v1/site-api.json']) {
    const response = await request('/TikTools-app/' + file);
    assert.equal(response.status, 308);
    assert.equal(response.headers.get('location'), base + '/studio/' + file);
  }
  assert.equal((await request('/other/demo/a.js')).status, 404);
});

test('the root sitemap serves the current Studio XML directly on GET and HEAD', async t => {
  const upstream = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.href, 'https://remakelive.github.io/remakelive-studio/sitemap.xml?v=2');
    return new Response(options.method === 'HEAD' ? null : '<urlset/>', {
      headers: { 'content-type': 'application/xml', etag: '"studio"' },
    });
  });
  for (const method of ['GET', 'HEAD']) {
    const res = await request('/sitemap.xml?v=2', { method });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'application/xml');
    assert.equal(res.headers.get('etag'), '"studio"');
    assert.equal(await res.text(), method === 'GET' ? '<urlset/>' : '');
    assert.equal(upstream.mock.calls.at(-1).arguments[1].method, method);
  }
  assert.equal((await request('/sitemap.xml', {method:'POST'})).status, 405);
  assert.equal((await request('/sitemap.xml/extra')).status, 404);
});

test('short Studio paths load from the existing GitHub Pages project', async t => {
  const upstream = t.mock.method(globalThis, 'fetch', async () => new Response('app'));
  assert.equal((await request('/studio?lang=es')).headers.get('location'), base + '/studio/?lang=es');
  assert.equal((await request('/studio-test/app/')).status, 404);
  const res = await request('/studio/app/?lang=es');
  assert.equal(await res.text(), 'app');
  assert.equal(upstream.mock.calls[0].arguments[0].href,
    'https://remakelive.github.io/remakelive-studio/app/?lang=es');
});

test('GitHub directory redirects preserve short Studio paths', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, {
    status: 301, headers: { location: '/remakelive-studio/es/?q=2' },
  }));
  assert.equal((await request('/studio/es?q=2')).headers.get('location'), base + '/studio/es/?q=2');
});

test('protected HTML keeps its CSP and caching without third-party script injection', async t => {
  t.mock.method(globalThis, 'fetch', async url => new Response('app', { headers: {
    'content-type': url.pathname.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8',
    'cache-control': 'max-age=600',
    'content-security-policy': "script-src 'self'",
  } }));
  for (const page of ['', 'index.html', '?locale=es', 'landing/es/', 'landing/en/index.html',
    'app/', 'app/login.html', 'app/plugin.html', 'app/overlay.html', 'demo/', 'demo/studio/']) {
    const res = await request('/studio/' + page);
    assert.equal(res.headers.get('cache-control'), 'max-age=600, no-transform');
    assert.equal(res.headers.get('content-security-policy'), "script-src 'self'");
  }
  for (const page of ['/studio/en/user/', '/studio/landing/assets/main.js', '/studio/app/main.js', '/stage-engine/demo/']) {
    assert.equal((await request(page)).headers.get('cache-control'), 'max-age=600');
  }
});

test('existing Studio clients and open tabs retain their direct endpoints', async t => {
  t.mock.method(globalThis, 'fetch', async url => new Response(url.href));
  for (const file of ['updates/stable.json', 'updates/latest', 'app/assets/a.js', 'demo/assets/a.css',
    'site-manifest.app.json', 'api/v1/site-api.json', 'api/v1/', 'landing/a.bin', 'app/model.wasm']) {
    const path = '/remakelive-studio/' + file + '?v=2';
    const response = await request(path);
    assert.equal(response.status, 200);
    assert.equal(await response.text(), 'https://remakelive.github.io' + path);
  }
});
