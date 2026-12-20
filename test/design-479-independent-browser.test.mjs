import assert from 'node:assert/strict';
import test from 'node:test';
import { browserOrSkip, serve } from './browser-page.mjs';

const root = '/docs/design/production/';

async function open(page, server, file) {
  await page.goto(`http://127.0.0.1:${server.address().port}${root}${file}`);
  await page.selectOption('#locale', 'nb');
  await page.waitForFunction(() => [...document.querySelectorAll('.phone')]
    .length === 2 && [...document.querySelectorAll('.phone')].every((phone) => phone.lang === 'nb'));
  await page.selectOption('#device', '320x640');
  await page.selectOption('#scale', '1.5');
  await page.waitForFunction(() => [...document.querySelectorAll('.phone')]
    .every((phone) => phone.style.getPropertyValue('--w') === '320px'
      && phone.style.getPropertyValue('--h') === '640px'
      && phone.style.getPropertyValue('--fs') === '1.5'));
}

async function reachable(locator, description) {
  await locator.scrollIntoViewIfNeeded();
  assert.ok(await locator.isVisible(), `${description}: visible after scrolling`);
  const clipped = await locator.evaluate((node) => {
    const rect = node.getBoundingClientRect();
    for (let parent = node.parentElement; parent; parent = parent.parentElement) {
      const style = getComputedStyle(parent);
      const bounds = parent.getBoundingClientRect();
      if (/(hidden|clip|auto|scroll)/.test(style.overflowX)
        && (rect.left < bounds.left - 1 || rect.right > bounds.right + 1)) return true;
      if (/(hidden|clip|auto|scroll)/.test(style.overflowY)
        && (rect.top < bounds.top - 1 || rect.bottom > bounds.bottom + 1)) return true;
      if (parent.classList.contains('phone')) break;
    }
    return false;
  });
  assert.equal(clipped, false, `${description}: not clipped inside the phone after scrolling`);
}

test('issue #479: nb English fallback and reachable critical controls at 320×640, text ×1.5', async (t) => {
  const chromium = await browserOrSkip(t);
  if (!chromium) return;
  const server = await serve();
  const browser = await chromium.launch();
  t.after(() => server.close());
  t.after(() => browser.close());

  for (const theme of ['light', 'dark']) {
    await t.test(theme, async (subtest) => {
      const page = await browser.newPage({ viewport: { width: 1000, height: 900 }, reducedMotion: 'reduce' });
      page.setDefaultTimeout(3000);
      subtest.after(() => page.close());
      const phone = page.locator(`.phone[data-theme="${theme}"]`);
      await open(page, server, 'settings.html');
      await reachable(phone.locator('.topbar .title'), `${theme} Settings heading`);
      await reachable(phone.locator('[data-key="lang-nb"]'), `${theme} language`);
      await reachable(phone.locator('[data-key="guides"]'), `${theme} Guides entry`);
      await phone.locator('[data-key="guides"]').click();
      await reachable(phone.locator('.topbar .title'), `${theme} Guides heading`);
      await reachable(phone.locator('[data-key="tag-belarus"]'), `${theme} Guides group`);
      await phone.locator('[data-key="tag-belarus"]').click();
      const count = phone.locator('.hide-status');
      await reachable(count, `${theme} hidden group count`);
      assert.equal(await count.textContent(), 'Hidden groups: 1', `${theme}: English fallback fills n`);

      await open(page, server, 'run.html');
      await page.selectOption('#panel', 'half');
      await reachable(phone.locator('.run-card .run-title'), `${theme} Walk card`);
      const photo = phone.locator('.run-photo').first();
      await reachable(photo, `${theme} Walk photo`);
      assert.equal(await photo.getAttribute('aria-label'), 'Photo 1 of 3', `${theme}: English fallback fills n and total`);
      await photo.click();
      const viewer = phone.locator('.run-large[role="img"]');
      await reachable(viewer, `${theme} photo viewer`);
      assert.equal(await viewer.getAttribute('aria-label'), 'Photo 1 of 3', `${theme}: viewer fills n and total`);
    });
  }
});
