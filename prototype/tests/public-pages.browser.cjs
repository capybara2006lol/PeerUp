const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

async function run() {
  const base=new URL(process.env.AUDIT_URL||'http://127.0.0.1:18752');
  assert.ok(['127.0.0.1','localhost'].includes(base.hostname));
  const shots=path.resolve(__dirname,'../qa/audit');
  fs.mkdirSync(shots,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
  try {
    const page=await browser.newPage();
    const fatal=[];
    page.on('pageerror',err=>fatal.push(err.message));
    const sitemap=await(await page.request.get(base+'sitemap.xml')).text();
    assert.match((await page.request.get(new URL('/robots.txt',base).href)).headers()['content-type'],/text\/plain/);
    const shell=await(await page.request.get(base.href)).text();
    const asset=shell.match(/src="(\/assets\/index-[^"]+\.js)"/)[1];
    const script=await page.request.get(new URL(asset,base).href,{headers:{'Accept-Encoding':'gzip'}});
    assert.equal(script.headers()['content-encoding'],'gzip');
    assert.match(script.headers()['cache-control'],/immutable/);
    assert.match((await page.request.get(new URL('/peerup-config.js',base).href)).headers()['cache-control'],/no-store/);
    assert.match((await page.request.get(new URL('/profile',base).href)).headers()['x-robots-tag'],/noindex/);
    const titles=new Set();
    for(const match of sitemap.matchAll(/<loc>https:\/\/peerup\.uz([^<]+)<\/loc>/g)){
      if(match[1]==='/mentors')continue; // Served by the isolated Java fixture test.
      const res=await page.request.get(new URL(match[1],base).href);
      assert.equal(res.status(),200,match[1]);
      const html=await res.text();
      const title=html.match(/<title>(.*?)<\/title>/)[1];
      assert.ok(!titles.has(title),title);
      titles.add(title);
      assert.ok(html.includes('href="https://peerup.uz'+match[1]+'"'));
      assert.ok(html.includes('<h1>') && html.includes('rel="canonical"') && html.includes('property="og:description"'),match[1]);
    }
    for(const width of [320,390,768,1440]){
      await page.setViewportSize({width,height:width<500?844:960});
      await page.goto(base.href);
      await page.locator('.welcome-photo').waitFor();
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width);
      if(width===1440){
        const copy=await page.locator('.welcome-copy').boundingBox(), photo=await page.locator('.welcome-photo').boundingBox();
        assert.ok(photo.x>=copy.width-1 && Math.abs(photo.y-copy.y)<2,'desktop photo must share the hero row');
      }
      if(width===390||width===1440)await page.screenshot({path:path.join(shots,'home-'+width+'.png')});
      await page.locator('.top-menu-toggle').click();
      await page.waitForSelector('dialog[open]');
      for(const key of [...Array(20).fill('Tab'),...Array(20).fill('Shift+Tab')]){
        await page.keyboard.press(key);
        assert.ok(await page.evaluate(()=>!!document.activeElement.closest('dialog')),'focus escaped');
      }
      await page.keyboard.press('Escape');
      assert.ok(await page.locator('.top-menu-toggle').evaluate(el=>el===document.activeElement));
      if(width===768){
        await page.evaluate(()=>document.documentElement.style.zoom='200%');
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow at 200%');
        await page.evaluate(()=>document.documentElement.style.zoom='');
      }
      if(width===320){
        await page.evaluate(()=>document.documentElement.style.zoom='200%');
        await page.locator('.top-menu-toggle').click();
        await page.keyboard.press('Escape');
        assert.ok(await page.locator('.top-menu-toggle').evaluate(el=>el===document.activeElement));
      }
    }
    await page.setViewportSize({width:390,height:844});
    await page.goto(new URL('/#/section/2.4',base).href);
    await page.waitForURL('**/section/2.4');
    await page.locator('.section-content h1').waitFor();
    assert.equal(new URL(page.url()).hash,'');
    await page.screenshot({path:path.join(shots,'topic-2.4.png'),fullPage:true});
    for(const lang of ['en','uz']){
      await page.locator('.top-menu-toggle').click();
      await page.locator('dialog select').selectOption(lang);
      await page.waitForFunction(lang=>document.documentElement.lang===lang,lang);
      const text=await page.locator('.section-content>p:not(.eyebrow)').first().innerText();
      assert.doesNotMatch(text,/[а-яё]/i);
    }
    assert.deepEqual(fatal,[]);
    assert.equal((await page.request.get(new URL('/audit-missing',base).href)).status(),404);
    console.log('Passed static route HTML, native links, viewport widths, modal keyboard, 200% zoom interaction, legacy URL and RU/EN/UZ.');
  } finally {await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
