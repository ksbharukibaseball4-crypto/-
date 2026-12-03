const { chromium } = require('playwright');
(async () => { const [html, png, w, h] = process.argv.slice(2);
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: +w, height: +h } });
  await pg.goto('file://' + require('path').resolve(html)); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(300); await pg.screenshot({ path: png }); await b.close(); })();
