// 可选的离线浏览器回归测试。使用独立上下文，不会访问已有的浏览器数据。
const { chromium } = require('playwright');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');

async function main() {
  const browser = await chromium.launch({
    headless: true,
    channel: process.env.BROWSER_CHANNEL || undefined,
  });
  try {
    const context = await browser.newContext({ offline: true, viewport: { width: 1366, height: 800 } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (req) => {
      if (/^https?:/.test(req.url())) errors.push(req.url());
    });
    page.setDefaultTimeout(12000);
    await page.goto(pathToFileURL(join(__dirname, 'index.html')).href);
    await page.evaluate('atelier.ready');
    await page.locator('.person').click();
    await page.locator('.spinR').click();
    assert.equal(await page.locator('#angle').innerText(), '右侧');
    await page.keyboard.press('Escape');
    await page.fill('#name', '小星');
    await page.locator('#submit .gold').click();
    await page.keyboard.press('e');
    assert.ok(await page.evaluate('g.coins > 80 && g.opened === 1'));
    await page.keyboard.press('a');
    await page.waitForFunction('g.x === 47 && !moving');
    await page.evaluate('g.coins=888;backTown(true);buy(2);dismiss();seek(21)');
    await page.locator('.inside .gold').first().click();
    await page.locator('.battleExtra .gold').click();
    await page.locator('#inputs .skill:nth-child(3)').click();
    await page.waitForFunction('g.dex.includes(21)&&g.balls[2]===0&&valid(g)');
    await page.locator('.inside .gold').first().click();
    await page.reload();
    await page.evaluate('atelier.ready');
    assert.ok(await page.evaluate('g.dex.includes(21)&&g.balls[2]===0&&valid(g)'));
    assert.deepEqual(errors, []);
    console.log('断网测试通过，角色预览、宝箱、移动、商店、捕捉与读档正常。');
  } finally {
    await browser.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
