/* Run against a local production build with Playwright available to Node. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

async function checkReader() {
  const base = new URL(process.env.READER_TEST_URL || 'http://127.0.0.1:18749');
  assert.ok(['localhost', '127.0.0.1'].includes(base.hostname));
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  const screenshotDir = process.env.READER_SCREENSHOTS;
  if (screenshotDir) fs.mkdirSync(screenshotDir, { recursive: true });
  async function capture(page, name) {
    if (screenshotDir) await page.screenshot({ path: path.join(screenshotDir, name + '.png') });
  }
  async function rendered(page, expected) {
    await page.waitForFunction(() => {
      const canvas = document.querySelector('.book-pdf-scroll canvas');
      return canvas?.width > 0 && !document.querySelector('.book-pdf-loading');
    }, null, { timeout: 90000 });
    assert.equal(await page.getByRole('spinbutton', { name: 'Номер страницы' }).inputValue(), String(expected));
  }
  try {
    for (const width of [1440, 390, 320, 768]) {
      const page = await browser.newPage({ viewport: { width, height: width < 500 ? 844 : 900 } });
      await page.route('**/api/v1/books', route => route.abort()); // Static library fallback.
      await page.goto(new URL('/#/book/statistics', base).href);
      const workerResponse = page.waitForResponse(r => /pdf\.worker[^/]+\.mjs$/.test(r.url()));
      await page.getByRole('link', { name: 'Начать читать' }).click();
      const worker = await workerResponse;
      assert.equal(worker.status(), 200);
      assert.match(worker.headers()['content-type'], /javascript/);
      await rendered(page, 1);
      await capture(page, 'reader-' + width);
      await page.goto(new URL('/#/section/2.4', base).href);
      await page.getByRole('link', { name: /Открыть страницу темы/ }).click();
      await rendered(page, 77);
      console.log(width, 'book and topic passed');
      await page.close();
    }
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.route('**/api/v1/books', route => route.abort());
    const pdfRequest = '**/*.pdf';
    await page.route(pdfRequest, route => route.abort());
    await page.goto(new URL('/#/book/statistics/read/2.4', base).href);
    await page.getByRole('alert').filter({ hasText: 'Не удалось открыть книгу.' }).waitFor();
    const fallback = page.getByRole('link', { name: 'Открыть PDF в новой вкладке' });
    assert.equal(new URL(await fallback.getAttribute('href'), base).hash, '#page=77');
    await capture(page, 'reader-retry');
    await page.unroute(pdfRequest);
    await page.getByRole('button', { name: 'Попробовать снова' }).click();
    await rendered(page, 77);
    console.log('fallback and retry passed');
  } finally {
    await browser.close();
  }
}
checkReader().catch(error => { console.error(error); process.exitCode = 1; });
