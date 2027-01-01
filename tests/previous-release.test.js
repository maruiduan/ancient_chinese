'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const download = require('../scripts/previous_release.cjs');
const hash = value => crypto.createHash('sha256').update(value).digest('hex').slice(0, 12);

function release(fonts) {
  const body = fonts ? JSON.stringify({ s001: fonts }) : '{"volumes":[]}';
  const key = fonts ? 'css/fonts/index/s0' : 'data/catalog';
  const asset = `${key}.${hash(body)}.json`;
  const map = `window.ASSET_URLS = ${JSON.stringify({ [key + '.json']: asset })};\nwindow.SITE_BUILD = "abc123";\n`;
  const mapRef = `js/asset-urls.${hash(map)}.js`;
  const files = { 'version.json': '{"build":"abc123"}', [asset]: body, [mapRef]: map,
    'index.html': `<html data-build="abc123"><a href="/">Home</a><script src="${mapRef}"></script></html>` };
  const requests = [];
  const fetchImpl = async (url, options) => {
    assert.equal(options.credentials, 'omit'); assert.equal(options.headers, undefined);
    const rel = new URL(url).pathname.slice('/site/'.length); requests.push(rel);
    const value = files[rel];
    return { ok: value !== undefined, status: value === undefined ? 404 : 200,
      arrayBuffer: async () => Buffer.from(value) };
  };
  return { files, asset, mapRef, requests, fetchImpl };
}
async function directory(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'previous-release-test-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  return path.join(root, 'previous');
}
test('downloads actual public release and validates every hash without credentials', async t => {
  const f = release(), output = await directory(t);
  assert.equal(await download('https://example.test/site/', output, f.fetchImpl), true);
  assert.equal(await fs.readFile(path.join(output, f.asset), 'utf8'), f.files[f.asset]);
  assert.equal(f.requests.filter(x => x === 'version.json').length, 2);
});
test('first deployment with no version falls back to checkout without output', async t => {
  const f = release(), output = await directory(t); delete f.files['version.json'];
  assert.equal(await download('https://example.test/site/', output, f.fetchImpl), false);
  await assert.rejects(fs.access(output));
});
test('corrupt previous resource aborts before exposing an output directory', async t => {
  const f = release(), output = await directory(t); f.files[f.asset] = 'corrupted';
  await assert.rejects(download('https://example.test/site/', output, f.fetchImpl), /hash disagrees/);
  await assert.rejects(fs.access(output));
});
test('missing previous resource blocks silent loss of compatibility', async t => {
  const f = release(), output = await directory(t); delete f.files[f.asset];
  await assert.rejects(download('https://example.test/site/', output, f.fetchImpl), /HTTP 404/);
});
test('missing hash can be restored only from identical real canonical bytes', async t => {
  const f = release(), output = await directory(t);
  f.files['data/catalog.json'] = f.files[f.asset]; delete f.files[f.asset];
  assert.equal(await download('https://example.test/site/', output, f.fetchImpl), true);
  assert.equal(await fs.readFile(path.join(output, f.asset), 'utf8'), f.files['data/catalog.json']);
});
test('a changed canonical file cannot stand in for an unavailable old hash', async t => {
  const f = release(), output = await directory(t);
  f.files['data/catalog.json'] = '{"changed":true}'; delete f.files[f.asset];
  await assert.rejects(download('https://example.test/site/', output, f.fetchImpl), /hash disagrees/);
});
test('release changes during download require a new coherent snapshot', async t => {
  const f = release(), output = await directory(t); let reads = 0;
  const fetchImpl = async (url, opts) => {
    if (url.endsWith('version.json') && ++reads === 2) f.files['version.json'] = '{"build":"changed"}';
    return f.fetchImpl(url, opts);
  };
  await assert.rejects(download('https://example.test/site/', output, fetchImpl), /changed during download/);
});
test('only HTTPS is accepted', async t => {
  await assert.rejects(download('http://example.test/site/', await directory(t), release().fetchImpl), /HTTPS/);
});
test('verified volume indexes retain each shared font exactly once', async t => {
  const s = `css/fonts/kai/s001-s.${hash('body')}.woff2`, title = `css/fonts/title/s0-0.${hash('title')}.woff2`;
  const f = release({ s, t: s, title }), output = await directory(t);
  f.files[s] = 'body';
  f.files['css/fonts/title/s0-0.woff2'] = 'title';
  await download('https://example.test/site/', output, f.fetchImpl);
  assert.equal(f.requests.filter(rel => rel === s).length, 1);
  assert.equal(await fs.readFile(path.join(output, title), 'utf8'), 'title');
});
test('reuse staged hashes, traverse local indexes and fetch only previous-only faces', async t => {
  const s = `css/fonts/kai/s001-s.${hash('body')}.woff2`, title = `css/fonts/title/s0-0.${hash('old')}.woff2`;
  const f = release({ s, t: s, title }), output = await directory(t), staged = output + '-staged';
  for (const [name, data] of [[s, 'body'], [f.asset, f.files[f.asset]]]) {
    await fs.mkdir(path.dirname(path.join(staged, name)), { recursive: true });
    await fs.writeFile(path.join(staged, name), data);
  }
  f.files[title] = 'old';
  await download('https://example.test/site/', output, f.fetchImpl, staged);
  assert.deepEqual(f.requests, ['version.json', 'index.html', f.mapRef, title, 'version.json', 'index.html']);
  assert.equal(await fs.readFile(path.join(output, title), 'utf8'), 'old');
  assert.equal(await fs.readFile(path.join(output, s), 'utf8'), 'body');
});
test('a local filename alone is insufficient evidence for a previous hash', async t => {
  const f = release(), output = await directory(t), staged = output + '-staged';
  await fs.mkdir(path.join(staged, 'data'), { recursive: true });
  await fs.writeFile(path.join(staged, f.asset), 'corrupt');
  await assert.rejects(download('https://example.test/site/', output, f.fetchImpl, staged), /hash disagrees/);
  await assert.rejects(fs.access(output));
});
test('font indexes cannot cause previous release to read unrelated paths', async t => {
  const f = release({ s: '../other.0123456789ab.woff2', t: '', title: '' });
  await assert.rejects(download('https://example.test/site/', await directory(t), f.fetchImpl), /Unsafe font/);
  assert.ok(!f.requests.some(rel => rel.includes('other')));
});
