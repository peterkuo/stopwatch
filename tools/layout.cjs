// Optional layout and interaction regression test. No server or network needed.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const { messages } = require('../locales.js');

async function check(browser) {
  const context = await browser.newContext({ offline:true, hasTouch:true, locale:'zh-TW' });
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(pathToFileURL('offline.html').href);
  const sizes = [[320,568],[360,800],[390,844],[768,1024],[800,1280],[1440,900],[400,620],
    [1024,768],[568,320],[800,360],[844,390],[1280,800],[320,480],[1920,1080]];
  for (const [width,height] of sizes) {
    await page.setViewportSize({width,height});
    const issues = await page.evaluate(async codes => {
      await new Promise(requestAnimationFrame);
      const id = name => document.getElementById(name);
      const rect = name => id(name).getBoundingClientRect();
      const positions = () => JSON.stringify(['primary','secondary','face'].map(rect));
      const before = positions();
      const dial = rect('face');
      const issues = [];
      function inspect(code) {
        const problem = msg => issues.push([innerWidth,innerHeight,code,msg]);
        const time = rect('value');
        // A zero-width SVG group once hid all digits even though the text was correct.
        if (time.width < dial.width*.6 || time.width > dial.width*.76) problem('readout width');
        if (positions() !== before) problem('controls moved');
        if (document.body.scrollWidth > innerWidth+1 || document.body.scrollHeight > innerHeight+1)
          problem('overflow');
        for (const key of ['primary','secondary']) {
          const b = rect(key);
          const s = id(key).lastElementChild.getBoundingClientRect();
          if (b.left < 0 || b.right > innerWidth || b.bottom > innerHeight || b.top < 48 ||
              s.width > b.width*.82 || s.bottom > b.bottom-3) problem(key);
        }
        if (!id('last').hidden && rect('last').top < time.top+time.height*.9) problem('lap');
      }
      for (const code of codes) {
        id('language').value = code;
        id('language').dispatchEvent(new Event('change'));
        inspect(code);
        id('primary').click();
        id('secondary').click();
        inspect(code);
        id('primary').click();
        inspect(code);
        id('secondary').click();
        id('reset').click();
        id('help').click();
        if (id('info').scrollWidth > id('info').clientWidth+1) issues.push([code,'help overflow']);
        id('close').click();
      }
      return issues;
    }, Object.keys(messages));
    errors.push(...issues);
  }
  assert.deepEqual(errors,[]);
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(() => {
    localStorage.setItem('webStopwatch.session',JSON.stringify({
      elapsed:3599900, running:true, started:Date.now(), laps:[1000]
    }));
  });
  await page.reload();
  await page.waitForFunction(() => document.getElementById('whole').textContent.startsWith('01:00:'));
  await page.tap('#secondary');
  await page.tap('#primary');
  assert.ok((await page.locator('#value').boundingBox()).width > 220);
  const frozen = await page.locator('#value').textContent();
  await page.tap('#last');
  assert.equal(await page.locator('#rows tr').count(),2);
  await page.tap('#closeLaps');
  await page.tap('#secondary');
  await page.tap('[data-text=cancel]');
  assert.equal(await page.locator('#value').textContent(),frozen);
  await page.tap('#secondary');
  await page.tap('#reset');
  assert.equal(await page.locator('#value').textContent(),'00:00.00');
  assert.deepEqual(errors,[]);
  console.log(sizes.length+' viewports × 18 languages, hour rollover, lap history and reset passed.');
}

async function run() {
  const browser = await chromium.launch({channel:process.argv[2] || undefined});
  try { await check(browser); } finally { await browser.close(); }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
