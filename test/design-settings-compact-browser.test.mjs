import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fragmentOf, parseCatalog } from '../docs/design/catalog-data.mjs';
import { browserOrSkip, serve } from './browser-page.mjs';

for (const variant of ['compact', 'atlas', 'medals']) {
  test(`${variant} settings in the catalog: language scope, walk, history and original tab`, t => review(t, variant));
}

async function review(t, variant) {
  const md = readFileSync(new URL('../docs/design/catalog.md', import.meta.url), 'utf8');
  const section = parseCatalog(md).find(({ title }) => title === 'Экраны');
  const item = section.items.find(({ title }) => title === 'Налады');
  const href = `production/settings.html#${variant}`;
  assert.ok(item.views.some(view => view.href === href));
  assert.equal(item.views[0].href, 'production/settings.html');
  const chromium = await browserOrSkip(t);
  if (!chromium) return;
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const server = await serve();
  t.after(() => server.close());
  const page = await browser.newPage({ viewport: { width: 1440, height: 1280 } });
  const base = `http://127.0.0.1:${server.address().port}/docs/design/catalog.html`;
  const link = (view) => `${base}#${fragmentOf(`${section.title}/${item.title}`, view)}`;
  await page.goto(link(href));
  const frame = page.frameLocator('#stage iframe');
  const phone = frame.locator('.phone').first();
  const key = name => phone.locator(`[data-key="${name}"]`);
  const ready = async name => key(name).waitFor({ timeout: 5000 });
  await ready('audio');
  assert.equal(await frame.locator('.phone').count(), 2);
  assert.equal(await phone.locator('.topbar .title').innerText(), 'Налады');
  assert.match(await key('audio').innerText(), /Беларуская/);
  const medals = variant === 'medals';
  const atlas = variant === 'atlas' || medals;
  assert.equal(await frame.locator('.skyline .panorama').count(), atlas ? 2 : 0);
  if (medals) {
    assert.match(await frame.locator('.board h1').innerText(), /Атлас з медальёнамі · прынята/);
    assert.equal(item.views.filter(view => view.label.includes('прынята')).length, 1);
    assert.equal(item.views.find(view => view.label.includes('прынята')).href, href);
    assert.equal(await frame.locator('.phone .srow .t-secondary:visible').count(), 0);
    assert.equal(await key('hints').innerText(), 'Падказкі гідаў');
    assert.equal(await key('guides').innerText(), 'Гіды для мяне');
    assert.equal(await phone.locator('.off .tag').innerText(), 'Хутка');
    assert.match(await key('consent').getAttribute('aria-description'), /Яшчэ не пыталі/);
    assert.match(await phone.locator('.warn').getAttribute('aria-description'), /Загрузкі застаюцца/);
    const radios = phone.getByRole('radio');
    assert.equal(await radios.locator('svg.medal').count(), 3);
    assert.deepEqual(await radios.allInnerTexts(), ['', '', '']);
    for (const name of ['Як у прылады', 'Светлая', 'Цёмная']) {
      assert.equal(await phone.getByRole('radio', { name, exact: true }).count(), 1);
    }
    const city = phone.locator('.body > .skyline');
    const before = await city.boundingBox();
    const ratings = await key('ratings').boundingBox();
    assert.ok(before.y >= ratings.y + ratings.height);
    await phone.locator('.scroll').evaluate(el => { el.scrollTop = el.scrollHeight; });
    assert.equal((await city.boundingBox()).y, before.y);
    await phone.locator('.scroll').evaluate(el => { el.scrollTop = 0; });
    await key('theme-system').focus();
    await key('theme-system').press('ArrowRight');
    await phone.locator('[data-key="theme-light"][aria-checked="true"]').waitFor({ timeout: 3000 });
    assert.ok(await key('theme-light').evaluate(el => el.matches(':focus')));
  }
  if (atlas) {
    for (const [mode, days] of [['light', 2], ['dark', 0], ['system', 1]]) {
      await key(`theme-${mode}`).click();
      await phone.locator(`[data-key="theme-${mode}"][aria-checked="true"]`).waitFor();
      assert.equal(await frame.locator('[data-theme="light"] .skyline .sun').count(), days);
      assert.equal(await frame.locator('[data-theme="dark"] .skyline .moon').count(), 2 - days);
    }
  }
  await key('audio').click();
  await ready('lang-pl');
  assert.equal(await phone.locator('[aria-pressed]').count(), 15);
  await key('lang-pl').click();
  await ready('ui');
  assert.match(await key('ui').innerText(), /Беларуская/);
  assert.match(await key('audio').innerText(), /Polski/);
  await key('ui').click();
  await key('lang-en').click();
  await ready('audio');
  assert.match(await key('ui').innerText(), /English/);
  assert.match(await key('audio').innerText(), /Polski/);
  await key('audio').click();
  await key('lang-auto').click();
  await ready('hints');
  assert.match(await key('audio').innerText(), /English/);
  await key('hints').click();
  await phone.locator('[data-key="hints"][aria-checked="false"]').waitFor();
  assert.equal(await frame.locator('[data-key="hints"][aria-checked="false"]').count(), 2);
  await frame.locator('#locale').selectOption('be');
  await frame.locator('#walk').selectOption('yes');
  await phone.locator('.topbar .walkbtn').waitFor({ timeout: 5000 });
  assert.match(await key('audio').innerText(), /Беларуская/);
  await key('history').click();
  await phone.locator('time').first().waitFor();
  const dates = await phone.locator('time').allInnerTexts();
  assert.equal(new Set(dates).size, 3);
  assert.match(dates[0], /15 снежня 2026 · 16:30/);
  assert.match(await phone.innerText(), /1 гісторыя/);
  await phone.locator('.topbar .iconbtn').first().click();
  await ready('history');
  assert.equal(await key('hints').getAttribute('aria-checked'), 'false');
  await frame.locator('#device').selectOption('320x640');
  if (variant === 'atlas') {
    await frame.locator('.phone[style*="--w: 320px"]').nth(1).waitFor();
    assert.ok(await key('theme-light').locator('span').evaluate(el =>
      el.clientHeight < 2 * parseFloat(getComputedStyle(el).lineHeight)), 'Светлая fits on one line');
  }
  await frame.locator('#scale').selectOption('1.5');
  await frame.locator('.phone[style*="--fs: 1.5"]').nth(1).waitFor();
  if (medals) {
    assert.ok(await phone.locator('.seg .medal').evaluateAll(nodes =>
      nodes.length === 3 && nodes.every(n => n.getBoundingClientRect().width >= 44)));
    assert.ok(await phone.locator('.scroll').evaluate(el => el.clientHeight > 340));
    await page.mouse.move(0, 0);
    // A programmatic focus after a pointer click does not trigger :focus-visible.
    await key('ui').press('Shift+Tab');
    assert.ok(await key('theme-system').evaluate(el => {
      const tip = getComputedStyle(el, '::after');
      const row = el.closest('.phone').querySelector('[data-key="ui"] .grow');
      return tip.visibility === 'visible' && el.getBoundingClientRect().bottom +
        parseFloat(tip.height) + parseFloat(tip.paddingTop) + parseFloat(tip.paddingBottom) <= row.getBoundingClientRect().top;
    }), 'large theme hint does not cover the language label');
  }
  assert.ok(await key('ui').locator('.value').evaluate(el => el.clientHeight < 2 * parseFloat(getComputedStyle(el).lineHeight)));
  for (const [view, selector] of Object.entries({
    settings: '[data-key="ui"]', ui: '[data-key="lang-be"]', audio: '[data-key="lang-auto"]',
    history: 'time', ratings: 'p.explain', guides: '.chips',
  })) {
    await frame.locator('#view').selectOption(view);
    await frame.locator('.phone').nth(1).locator(selector).first().waitFor({ timeout: 5000 });
    assert.ok(await frame.locator('.phone').evaluateAll(nodes => nodes.length === 2 &&
      nodes.every(node => node.clientWidth === 320 && node.style.getPropertyValue('--fs') === '1.5' &&
        [...node.querySelectorAll('.scroll, .srow, .title')].every(el => el.scrollWidth <= el.clientWidth + 1))), view);
  }
  await page.setViewportSize({ width: 320, height: 512 });
  const preview = page.locator('#stage iframe');
  await preview.scrollIntoViewIfNeeded();
  assert.ok((await preview.boundingBox()).height >= 512);
  await page.goto(link(item.views[0].href));
  await frame.locator('.phone').first().locator('.chips .chip').first().waitFor();
  assert.equal(await key('audio').count(), 0);
}
