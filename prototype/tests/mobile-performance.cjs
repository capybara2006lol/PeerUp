// Run with a loopback origin against each production build using the same Chrome binary.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

async function measure() {
  const url = new URL(process.argv[2]);
  assert.ok(['localhost', '127.0.0.1'].includes(url.hostname));
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    for (let run = 1; run <= 3; run++) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      await page.route('**/api/v1/**', route => route.fulfill({status:503,body:''}));
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 93750,
      });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await page.addInitScript(() => new PerformanceObserver(list => {
        window.lastLcp = list.getEntries().at(-1).startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true }));
      await page.goto(url.href, { waitUntil: 'networkidle' });
      await page.waitForFunction(() => document.querySelector('.welcome-photo')?.naturalWidth > 0);
      await page.waitForTimeout(1000);
      console.log(run, await page.evaluate(() => {
        const resources = performance.getEntriesByType('resource');
        return { lcp: window.lastLcp, hero: resources.filter(r => r.name.includes('hero-')).map(r => r.name.split('/').pop()),
          bytes: resources.filter(r => /\.(js|css)$/.test(r.name)).reduce((sum, r) => sum + r.encodedBodySize, 0) };
      }));
      await page.close();
    }
  } finally { await browser.close(); }
}
measure().catch(e => { console.error(e); process.exitCode = 1; });
