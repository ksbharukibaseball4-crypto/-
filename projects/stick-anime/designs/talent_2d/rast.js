const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const [src, out, sc] = process.argv.slice(2); const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: +(sc || 1) });
  await pg.setContent(`<html><body style="margin:0;background:#000">${fs.readFileSync(src, 'utf8')}</body></html>`);
  await pg.screenshot({ path: out }); await b.close(); })();
