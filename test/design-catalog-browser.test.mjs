// Issue #481 (T03) — the design catalog link restores the chosen view. A real
// Chromium drives the canonical gallery (docs/design/catalog.html), which reads
// its registry from catalog.md: picking a second tab rewrites the fragment,
// reload and a fresh browser context open the same view, old, stale and corrupt
// fragments fall back safely, and reordering a row's links does not move an
// already-created link.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { browserOrSkip, serve } from './browser-page.mjs';
import { fragmentOf, parseCatalog, parseFragment } from '../docs/design/catalog-data.mjs';

const here = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'design');
const pairs = parseCatalog(fs.readFileSync(path.join(here, 'catalog.md'), 'utf8'))
  .flatMap((section) => section.items.map((item) => ({ section, item })));
const guides = pairs.find(({ item }) => item.title === 'Гіды');
const firstViewable = pairs.find(({ item }) => item.views.length > 0);
const GUIDES_SECOND = guides.item.views[1].href;
const IMAGE_PAIR = pairs.find(({ item }) => item.title.startsWith('app-entry-2026-10-19'));
const IMAGE_SECOND = IMAGE_PAIR.item.views[1].href;
const H2_PAIR = pairs.find(({ item }) => item.title === 'Месца — H2, картка «Момант»');

test('the canonical catalog link restores the chosen view', async (t) => {
  const chromium = await browserOrSkip(t);
  if (!chromium) return;
  const server = await serve();
  const browser = await chromium.launch();
  t.after(async () => { await browser.close(); server.close(); });
  const base = `http://127.0.0.1:${server.address().port}/docs/design/catalog.html`;
  const errors = [];
  const newPage = async () => {
    const page = await browser.newPage();
    page.on('pageerror', (error) => errors.push(String(error)));
    return page;
  };

  await t.test('a second tab of an HTML item survives reload and a fresh context', async () => {
    const page = await newPage();
    await page.goto(base);
    await page.locator('#list .item', { hasText: /^Гіды/ }).click();
    await page.waitForSelector('#stage iframe');
    await page.locator('#meta .tab', { hasText: 'Паліроўка' }).click();
    assert.equal(await page.locator('#stage iframe').getAttribute('src'), GUIDES_SECOND);
    assert.match(page.url(), /#v2\//, 'the fragment is versioned');
    assert.match(page.url(), new RegExp(encodeURIComponent(GUIDES_SECOND)), 'the fragment carries the registered key');
    const link = page.url();
    await page.reload();
    await page.waitForSelector('#stage iframe');
    assert.equal(await page.locator('#stage iframe').getAttribute('src'), GUIDES_SECOND);
    const fresh = await newPage();
    await fresh.goto(link);
    await fresh.waitForSelector('#stage iframe');
    assert.equal(await fresh.locator('#stage iframe').getAttribute('src'), GUIDES_SECOND);
    await fresh.close();
    await page.close();
  });

  await t.test('H2 catalog views open four treatments and leave the normal place screen intact', async () => {
    assert.ok(H2_PAIR, 'the H2 comparison is registered in the catalog');
    for (const view of H2_PAIR.item.views) {
      const page = await newPage();
      await page.goto(`${base}#${fragmentOf(`${H2_PAIR.section.title}/${H2_PAIR.item.title}`, view.href)}`);
      await page.waitForFunction((href) => document.querySelector('#stage iframe')?.getAttribute('src') === href, view.href);
      const frame = page.frameLocator('#stage iframe');
      await frame.locator('.h2-sample').first().waitFor();
      assert.equal(await page.locator('#stage iframe').getAttribute('src'), view.href);
      assert.equal(await frame.locator('.h2-sample').count(), 4, view.href);
      assert.equal(await frame.locator('.h2-card').count(), 4, view.href);
      assert.equal(await frame.locator('.h2-play').count(), 4, view.href);
      assert.equal(await frame.locator('.h2-guide').count(), 4, view.href);
      await page.close();
    }
    const page = await newPage();
    await page.goto(new URL('production/place.html', base).href);
    await page.locator('.moment-card').first().waitFor();
    assert.equal(await page.locator('.moment-card').count(), 2);
    assert.equal(await page.locator('.h2-sample').count(), 0);
    await page.close();
  });

  await t.test('a second tab of an image item survives reload and a fresh context', async () => {
    const page = await newPage();
    await page.goto(base);
    await page.locator('#list .item', { hasText: /^app-entry-2026-10-19/ }).click();
    await page.waitForSelector('#stage img');
    await page.locator('#meta .tab', { hasText: 'варыянты' }).click();
    assert.equal(await page.locator('#stage img').getAttribute('src'), IMAGE_SECOND);
    const link = page.url();
    await page.reload();
    await page.waitForSelector('#stage img');
    assert.equal(await page.locator('#stage img').getAttribute('src'), IMAGE_SECOND);
    const fresh = await newPage();
    await fresh.goto(link);
    await fresh.waitForSelector('#stage img');
    assert.equal(await fresh.locator('#stage img').getAttribute('src'), IMAGE_SECOND);
    await fresh.close();
    await page.close();
  });

  await t.test('an old item-only fragment and a stale view key open the first view', async () => {
    const key = `${guides.section.title}/Гіды`;
    for (const fragment of [encodeURIComponent(key), fragmentOf(key, 'production/gone.html')]) {
      const page = await newPage();
      await page.goto(`${base}#${fragment}`);
      await page.waitForSelector('#stage iframe');
      assert.equal(await page.locator('#stage iframe').getAttribute('src'), guides.item.views[0].href, fragment);
      await page.close();
    }
  });

  await t.test('a corrupt or unknown-item fragment opens the default first viewable item', async () => {
    for (const fragment of ['%', fragmentOf('screen-that-does-not-exist', GUIDES_SECOND), 'v2/%/x']) {
      const page = await newPage();
      await page.goto(`${base}#${fragment}`);
      await page.waitForSelector('#stage iframe, #stage img');
      const current = await page.locator('#list .item[aria-current="true"] .name').textContent();
      assert.equal(current, firstViewable.item.title, fragment);
      const source = await page.locator('#stage iframe, #stage img').first().getAttribute('src');
      assert.equal(source, firstViewable.item.views[0].href, fragment);
      await page.close();
    }
  });

  await t.test('reordering a row does not move an already-created link', async () => {
    const real = fs.readFileSync(path.join(here, 'catalog.md'), 'utf8');
    const swapped = real.replace(
      '[Фінальны макет](production/guides.html), [Паліроўка](production/guides-polish.html), [Каталог гідаў](brand/outputs/GUIDES-catalog/prototype.html)',
      '[Фінальны макет](production/guides.html), [Каталог гідаў](brand/outputs/GUIDES-catalog/prototype.html), [Паліроўка](production/guides-polish.html)',
    );
    assert.notEqual(swapped, real, 'the guides row of catalog.md was found');
    const page = await newPage();
    await page.goto(base);
    await page.locator('#list .item', { hasText: /^Гіды/ }).click();
    await page.locator('#meta .tab', { hasText: 'Паліроўка' }).click();
    await page.waitForSelector('#stage iframe');
    await page.route('**/catalog.md', (route) => route.fulfill({ body: swapped, contentType: 'text/markdown' }));
    await page.reload();
    await page.waitForSelector('#stage iframe');
    assert.equal(await page.locator('#stage iframe').getAttribute('src'), GUIDES_SECOND, 'the link target stayed');
    assert.equal(await page.locator('#meta .tab[aria-pressed="true"]').textContent(), 'Паліроўка', 'the label travels with its view');
    await page.close();
  });

  assert.deepEqual(errors, [], 'no page errors while driving the catalog');
});


const settings = pairs.find(({ item }) => item.title === 'Налады');
const menu = pairs.find(({ item }) => item.title === 'Галоўнае меню');
const defaults = { device: '390x844', locale: 'be', scale: 1 };
const shared = { device: '320x640', locale: 'en', scale: 1.5 };
const linkFor = (pair, state) => fragmentOf(pair.section.title + '/' + pair.item.title, pair.item.views[0].href, state);

test('the canonical catalog restores and shares common board controls (#482)', async (t) => {
  const chromium = await browserOrSkip(t);
  if (!chromium) return;
  const server = await serve();
  const browser = await chromium.launch();
  t.after(async () => { await browser.close(); server.close(); });
  const base = 'http://127.0.0.1:' + server.address().port + '/docs/design/catalog.html';

  const currentState = (page) => parseFragment(new URL(page.url()).hash.slice(1))?.board;
  async function expectBoard(page, expected) {
    const frame = page.frameLocator('#stage iframe');
    const phones = frame.locator('.phone');
    await page.waitForFunction((state) => {
      const doc = document.querySelector('#stage iframe')?.contentDocument;
      const nodes = [...(doc?.querySelectorAll('.phone') ?? [])];
      return nodes.length === 2 && nodes.every((node) =>
        node.lang === state.locale &&
        node.style.getPropertyValue('--w').replace('px', '') + 'x' + node.style.getPropertyValue('--h').replace('px', '') === state.device &&
        Number(node.style.getPropertyValue('--fs')) === state.scale);
    }, expected);
    assert.deepEqual(await phones.evaluateAll((nodes) => nodes.map((node) => ({
      locale: node.lang,
      device: node.style.getPropertyValue('--w').replace('px', '') + 'x' + node.style.getPropertyValue('--h').replace('px', ''),
      scale: Number(node.style.getPropertyValue('--fs')),
    }))), [expected, expected]);
    assert.equal(await frame.locator('#device').inputValue(), expected.device);
    assert.equal(await frame.locator('#locale').inputValue(), expected.locale);
    assert.equal(await frame.locator('#scale').inputValue(), String(expected.scale));
    await page.waitForFunction((state) => {
      const params = new URLSearchParams(location.hash.split('?')[1]);
      return params.get('device') === state.device && params.get('locale') === state.locale && params.get('scale') === String(state.scale);
    }, expected);
    assert.deepEqual(currentState(page), expected);
  }

  await t.test('fresh contexts open both themes with the shared settings on two boards', async () => {
    for (const pair of [settings, guides]) {
      const page = await browser.newPage();
      await page.goto(base + '#' + linkFor(pair, shared));
      await expectBoard(page, shared);
      await page.close();
    }
  });

  await t.test('the existing Italian menu option survives sharing but falls back on other boards', async () => {
    const page = await browser.newPage();
    await page.goto(base + '#' + linkFor(menu, shared));
    await expectBoard(page, shared);
    await page.frameLocator('#stage iframe').locator('#locale').selectOption('it');
    await expectBoard(page, { ...shared, locale: 'it' });
    const fresh = await browser.newPage();
    await fresh.goto(page.url());
    await expectBoard(fresh, { ...shared, locale: 'it' });
    await fresh.goto(base + '#' + linkFor(settings, { ...shared, locale: 'it' }));
    await fresh.reload();
    await expectBoard(fresh, { ...shared, locale: 'be' });
    await fresh.close();
    await page.close();
  });

  await t.test('invalid or repeated fields fall back independently; unknown versions preserve the view', async () => {
    const page = await browser.newPage();
    const target = base + '#' + linkFor(settings);
    await page.goto(target + '?board=1&locale=en&locale=pl&device=320x640&scale=1.5&form=secret');
    await expectBoard(page, { ...shared, locale: 'be' });
    assert.ok(!page.url().includes('secret'));
    await page.goto(target + '?board=1&device=unknown&locale=en&scale=100');
    await page.reload();
    await expectBoard(page, { ...defaults, locale: 'en' });
    await page.goto(target + '?board=99&device=320x640&locale=en&scale=1.5');
    await page.reload();
    await expectBoard(page, defaults);
    assert.equal(await page.locator('#stage iframe').getAttribute('src'), settings.item.views[0].href);
    await page.close();
  });

  await t.test('the last change determines the URL and both phones; only the active same-origin frame can publish', async () => {
    const page = await browser.newPage();
    await page.goto(base + '#' + linkFor(settings));
    await expectBoard(page, defaults);
    const historyLength = await page.evaluate(() => history.length);
    const frame = page.frameLocator('#stage iframe');
    await frame.locator('#locale').evaluate((select) => {
      for (const value of ['pl', 'be', 'en']) {
        select.value = value;
        select.dispatchEvent(new Event('change'));
      }
      for (const [id, value] of [['device', '320x640'], ['scale', '1.5']]) {
        const control = document.getElementById(id);
        control.value = value;
        control.dispatchEvent(new Event('change'));
      }
    });
    await expectBoard(page, shared);
    const url = page.url();
    await page.evaluate(() => {
      const active = document.querySelector('#stage iframe').contentWindow;
      const other = document.createElement('iframe');
      document.body.append(other);
      const data = { type: 'kudy:board-state', state: { device: '430x932', locale: 'pl', scale: 1 } };
      window.dispatchEvent(new MessageEvent('message', { source: active, origin: 'https://other.invalid', data }));
      window.dispatchEvent(new MessageEvent('message', { source: other.contentWindow, origin: location.origin, data }));
      window.dispatchEvent(new MessageEvent('message', { source: active, origin: location.origin, data: { ...data, state: { ...data.state, scale: 100 } } }));
      window.dispatchEvent(new MessageEvent('message', { source: active, origin: location.origin, data: { ...data, state: { ...data.state, locale: 'it' } } }));
      other.remove();
    });
    assert.equal(page.url(), url);
    await page.evaluate(() => {
      window.dispatchEvent(new MessageEvent('message', {
        source: document.querySelector('#stage iframe').contentWindow,
        origin: location.origin,
        data: {
          type: 'kudy:board-state',
          state: { device: '320x640', locale: 'en', scale: 1.5, form: 'private-value' },
        },
      }));
    });
    assert.equal(page.url(), url);
    assert.equal(await page.evaluate(() => history.length), historyLength);
    const fresh = await browser.newPage();
    await fresh.goto(url);
    await expectBoard(fresh, shared);
    await fresh.close();
    await page.locator('#list .item', { hasText: /^Гіды/ }).click();
    await expectBoard(page, defaults);
    await page.locator('#meta .tab', { hasText: 'Паліроўка' }).click();
    await expectBoard(page, defaults);
    await page.close();
  });

  await t.test('standalone and archive links keep their previous behavior', async () => {
    const page = await browser.newPage();
    await page.goto(new URL('production/settings.html', base).href);
    await page.locator('.phone').nth(1).waitFor();
    assert.equal(await page.locator('#locale').inputValue(), 'be');
    assert.equal(await page.locator('#device').inputValue(), '390x844');
    assert.equal(await page.locator('#scale').inputValue(), '1');
    assert.equal(new URL(page.url()).hash, '');
    await page.goto(base + '#' + linkFor(settings, shared));
    await expectBoard(page, shared);
    await page.locator('#meta .tab', { hasText: 'Макет налад' }).click();
    await page.waitForFunction((href) => document.querySelector('#stage iframe')?.getAttribute('src') === href, settings.item.views[1].href);
    assert.equal(currentState(page), undefined);
    const archive = fragmentOf(settings.section.title + '/' + settings.item.title, settings.item.views[1].href, shared);
    await page.goto(base + '#' + archive);
    await page.reload();
    await page.waitForFunction(() => !location.hash.includes('?'), undefined, { timeout: 5000 });
    assert.equal(await page.locator('#stage iframe').getAttribute('src'), settings.item.views[1].href);
    const image = fragmentOf(IMAGE_PAIR.section.title + '/' + IMAGE_PAIR.item.title, IMAGE_SECOND, shared);
    await page.goto(base + '#' + image);
    await page.reload();
    await page.waitForSelector('#stage img');
    assert.equal(currentState(page), undefined);
    await page.close();
  });
});
