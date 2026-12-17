const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const n of [1, 2, 3]) { await p.goto('file://' + __dirname + `/m${n}.html`); await p.waitForTimeout(400); await p.screenshot({ path: __dirname + `/m${n}.png` }); }
  await b.close(); })();
