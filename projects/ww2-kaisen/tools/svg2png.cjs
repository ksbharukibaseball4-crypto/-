const { chromium } = require('playwright');
(async () => { const [svg, png, w, h] = process.argv.slice(2);
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: +w, height: +h } });
  await pg.goto('file://' + require('path').resolve(svg)); await pg.screenshot({ path: png }); await b.close(); })();
