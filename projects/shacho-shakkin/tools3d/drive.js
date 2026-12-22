const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path'); const { spawn } = require('child_process');
const ROOT = __dirname; const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
(async () => {
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port; const a = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('[page]', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.error('[console]', m.text()); });
  await page.goto(`http://127.0.0.1:${port}/index.html`); await page.waitForFunction('window.ready===true', null, { timeout: 180000 });
  if (a[0] === 'still') { const out = a[1]; for (const t of a.slice(2)) { const t0 = Date.now(); await page.evaluate((t) => window.renderAt(t), +t); await page.screenshot({ path: `${out}/s_${(+t).toFixed(1).padStart(5, '0')}.png` }); console.log(t, Date.now() - t0, 'ms'); } }
  else { const [_, out, i, k] = a; const tl = JSON.parse(fs.readFileSync(path.join(ROOT, 'timeline.json'))); const N = Math.round(tl.duration * 30); const s = Math.floor(N * i / k), e = Math.floor(N * (+i + 1) / k);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '15', '-preset', 'medium', '-pix_fmt', 'yuv420p', `${out}/seg_${i}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = s; f < e; f++) { await page.evaluate((t) => window.renderAt(t), f / 30); const buf = await page.screenshot({ type: 'jpeg', quality: 95 }); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r)); if (f % 60 === 0) console.log(i, f, e); }
    ff.stdin.end(); await new Promise((r) => ff.on('close', r)); }
  await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
