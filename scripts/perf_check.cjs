'use strict';
/**
 * Re-runnable performance & health check for lucca.top (live URL or local staged dir).
 * Usage:
 *   node scripts/perf_check.cjs https://lucca.top [--strict] [--json out.json]
 *   node scripts/perf_check.cjs /tmp/lucca-stage [--strict]
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const jsonIdx = args.indexOf('--json');
const jsonOut = jsonIdx !== -1 ? args[jsonIdx + 1] : null;
const baseArg = args.find((a, i) => !a.startsWith('--') && (jsonIdx < 0 || i !== jsonIdx + 1)) || 'https://lucca.top';

const PROFILES = {
  none: null,
  fast4g: { offline: false, latency: 40, downloadThroughput: (10 * 1024 * 1024) / 8, uploadThroughput: (5 * 1024 * 1024) / 8 },
  fast3g: { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 },
};

const chrome = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/opt/google/chrome/chrome']
  .find((p) => fs.existsSync(p));
if (!chrome) {
  console.error('Chrome/Chromium not found');
  process.exit(2);
}

function startStaticServer(rootDir) {
  const mime = {
    '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
    '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png',
    '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
    '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg',
  };
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      let filePath = path.join(rootDir, urlPath === '/' ? 'index.html' : urlPath);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) filePath = path.join(filePath, 'index.html');
      if (!fs.existsSync(filePath)) { res.writeHead(404); res.end('Not found'); return; }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, url: 'http://127.0.0.1:' + server.address().port }));
  });
}

async function measurePage({ url, viewport, profileName, readyExpr }) {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lucca-perf-'));
  const child = spawn(chrome, [
    '--headless=new', '--no-sandbox', '--disable-gpu-sandbox', '--use-gl=angle', '--use-angle=swiftshader-webgl',
    '--enable-webgl', '--ignore-gpu-blocklist', '--disable-dev-shm-usage',
    '--user-data-dir=' + userDataDir, '--remote-debugging-pipe', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] });

  const pending = new Map();
  let seq = 0, buf = '', sessionId;
  const reqs = new Map();
  const consoleErrors = [];

  function send(method, params = {}) {
    const id = ++seq;
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('CDP timeout ' + method)), 45000);
      pending.set(id, (m) => { clearTimeout(t); m.error ? reject(new Error(method + ': ' + m.error.message)) : resolve(m.result); });
      child.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
    });
  }

  child.stdio[4].on('data', (chunk) => {
    buf += chunk.toString('utf8');
    let idx;
    while ((idx = buf.indexOf('\0')) !== -1) {
      const raw = buf.slice(0, idx); buf = buf.slice(idx + 1);
      if (!raw) continue;
      const msg = JSON.parse(raw);
      if (msg.id) { pending.get(msg.id)?.(msg); pending.delete(msg.id); continue; }
      const { method, params } = msg;
      if (method === 'Network.requestWillBeSent') {
        reqs.set(params.requestId, { url: params.request.url, bytes: 0, status: 0, cacheControl: '' });
      } else if (method === 'Network.responseReceived') {
        const r = reqs.get(params.requestId);
        if (r) {
          r.status = params.response.status;
          const h = params.response.headers || {};
          r.cacheControl = h['cache-control'] || h['Cache-Control'] || '';
        }
      } else if (method === 'Network.loadingFinished') {
        const r = reqs.get(params.requestId);
        if (r) r.bytes = params.encodedDataLength || 0;
      } else if (method === 'Runtime.exceptionThrown') {
        consoleErrors.push('ex:' + (params.exceptionDetails.exception?.description || params.exceptionDetails.text));
      } else if (method === 'Runtime.consoleAPICalled' && params.type === 'error') {
        consoleErrors.push('err:' + (params.args || []).map((a) => a.value ?? a.description).join(' '));
      }
    }
  });

  try {
    const { targetInfos } = await send('Target.getTargets');
    const pageTarget = targetInfos.find((t) => t.type === 'page') || (await send('Target.createTarget', { url: 'about:blank' }));
    const attached = await send('Target.attachToTarget', { targetId: pageTarget.targetId, flatten: true });
    sessionId = attached.sessionId;
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Network.enable');
    await send('Network.setCacheDisabled', { cacheDisabled: true });
    await send('Emulation.setDeviceMetricsOverride', {
      width: viewport.w, height: viewport.h, deviceScaleFactor: 2, mobile: viewport.mobile,
    });
    const prof = PROFILES[profileName];
    if (prof) await send('Network.emulateNetworkConditions', prof);

    const t0 = Date.now();
    await send('Page.navigate', { url });
    let readyMs = -1;
    for (let i = 0; i < 300; i++) {
      const r = await send('Runtime.evaluate', { expression: readyExpr, returnByValue: true });
      if (r.result?.value) { readyMs = Date.now() - t0; break; }
      await delay(100);
    }
    await delay(300);
    const imgCheck = await send('Runtime.evaluate', {
      expression: '(() => { const imgs = [...document.querySelectorAll("img")]; return { total: imgs.length, broken: imgs.filter(i => i.complete && i.naturalWidth === 0).map(i => i.src) }; })()',
      returnByValue: true,
    });

    const list = [...reqs.values()];
    const totalBytes = list.reduce((s, r) => s + r.bytes, 0);
    const glbCount = list.filter((r) => r.url.endsWith('.glb')).length;
    const failedReqs = list.filter((r) => r.status >= 400).map((r) => r.status + ' ' + r.url);
    return {
      url, viewport: viewport.name, profile: profileName, readyMs,
      totalKB: Math.round(totalBytes / 1024), reqCount: list.length, glbCount,
      brokenImages: imgCheck.result?.value?.broken || [],
      failedReqs, consoleErrors,
    };
  } finally {
    child.kill('SIGKILL');
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }
}

(async () => {
  let baseUrl = baseArg.replace(/\/$/, '');
  let srv = null;
  let localRoot = null;
  if (!/^https?:\/\//.test(baseArg)) {
    localRoot = path.resolve(baseArg);
    // stage_site builds the reader. Like browser.cjs, use the adjacent www source for these pages.
    if (fs.existsSync(path.join(localRoot, 'js/asset-urls.js')) && !fs.existsSync(path.join(localRoot, 'astro'))) {
      localRoot = path.resolve(__dirname, '../www');
    }
    srv = await startStaticServer(localRoot);
    baseUrl = srv.url;
  }

  const ipad = { name: 'ipad-land', w: 1180, h: 820, mobile: false };
  const phone = { name: 'phone', w: 390, h: 844, mobile: true };

  const jobs = [
    { name: 'home-4g', url: baseUrl + '/index.html', viewport: ipad, profileName: 'fast4g', expectZeroGlb: true,
      readyExpr: 'document.readyState === "complete" && document.querySelectorAll("a").length > 3' },
    { name: 'home-3g', url: baseUrl + '/index.html', viewport: phone, profileName: 'fast3g', expectZeroGlb: true,
      readyExpr: 'document.readyState === "complete" && document.querySelectorAll("a").length > 3' },
    { name: 'astro-4g', url: baseUrl + '/astro/index.html', viewport: ipad, profileName: 'fast4g', expectZeroGlb: false,
      readyExpr: '!!document.querySelector("canvas") && (!document.querySelector("#loader") || document.querySelector("#loader").hidden || getComputedStyle(document.querySelector("#loader")).opacity === "0" || getComputedStyle(document.querySelector("#loader")).display === "none")' },
    { name: 'history-4g', url: baseUrl + '/history/index.html', viewport: ipad, profileName: 'fast4g', expectZeroGlb: true,
      readyExpr: '(!document.querySelector("#boot-loader") || document.querySelector("#boot-loader").hidden || getComputedStyle(document.querySelector("#boot-loader")).opacity === "0") && !!document.querySelector(".river-canvas, svg")' },
    { name: 'history-3g', url: baseUrl + '/history/index.html', viewport: phone, profileName: 'fast3g', expectZeroGlb: true,
      readyExpr: '(!document.querySelector("#boot-loader") || document.querySelector("#boot-loader").hidden || getComputedStyle(document.querySelector("#boot-loader")).opacity === "0") && !!document.querySelector(".river-canvas, svg")' },
  ];

  // Auto-include /subjects/index.html when present locally or requested via --subjects
  const hasLocalSubjects = localRoot && fs.existsSync(path.join(localRoot, 'subjects', 'index.html'));
  if (hasLocalSubjects || args.includes('--subjects')) {
    jobs.push(
      { name: 'subjects-4g', url: baseUrl + '/subjects/index.html', viewport: ipad, profileName: 'fast4g', expectZeroGlb: true,
        readyExpr: 'document.readyState === "complete" && !!document.querySelector("[data-hall], .hall-card, .subject-node")' },
      { name: 'subjects-3g', url: baseUrl + '/subjects/index.html', viewport: phone, profileName: 'fast3g', expectZeroGlb: true,
        readyExpr: 'document.readyState === "complete" && !!document.querySelector("[data-hall], .hall-card, .subject-node")' },
    );
  }

  if ((localRoot && fs.existsSync(path.join(localRoot, 'phonics/index.html'))) || args.includes('--phonics')) {
    for (const [viewport, profileName] of [[ipad, 'fast4g'], [phone, 'fast3g']]) {
      jobs.push({ name: 'phonics-' + profileName.slice(-2), url: baseUrl + '/phonics/index.html',
        viewport, profileName, expectZeroGlb: true,
        readyExpr: 'document.querySelector("#stage")?.dataset.renderer === "webgl"' });
    }
  }

  const results = [];
  let failures = 0;
  for (const job of jobs) {
    const res = await measurePage(job);
    results.push({ name: job.name, ...res });
    const bad = res.readyMs < 0 || res.brokenImages.length > 0 || res.failedReqs.length > 0 || res.consoleErrors.length > 0 || (job.expectZeroGlb && res.glbCount > 0);
    if (bad) failures++;
    console.log(
      `${bad ? 'FAIL' : 'PASS'} ${job.name.padEnd(12)} ready=${String(res.readyMs).padStart(5)}ms  bytes=${String(res.totalKB).padStart(4)}KB  reqs=${String(res.reqCount).padStart(2)}  glbs=${res.glbCount}  broken=${res.brokenImages.length}  fails=${res.failedReqs.length}  errs=${res.consoleErrors.length}`,
    );
  }

  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(results, null, 2));
  if (srv) srv.server.close();
  if (strict && failures > 0) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
