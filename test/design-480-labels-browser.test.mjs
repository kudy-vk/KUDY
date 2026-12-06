import assert from 'node:assert/strict';
import test from 'node:test';
import { browserOrSkip, serve } from './browser-page.mjs';

const locales = ['nb', 'pl', 'da', 'nl', 'pt', 'be', 'en'];
const themes = ['light', 'dark'];
const expected = {
  be: { filter: 'Фільтры', all: 'Усе гіды', none: 'няма', map: 'Карта маршруту', open: 'Павялічыць карту', close: 'Зачыніць карту', show: 'Паказаць усё', collapse: 'Згарнуць', buy: 'Купіць', dismiss: 'Не цяпер' },
  en: { filter: 'Filters', all: 'All guides', none: 'none', map: 'Route map', open: 'Enlarge the map', close: 'Close the map', show: 'Show all', collapse: 'Collapse', buy: 'Buy', dismiss: 'Not now' },
};
const offerActions = {
  nb: ['Kjøp', 'Ikke nå'], pl: ['Kup', 'Nie teraz'], da: ['Køb', 'Ikke nu'],
  nl: ['Kopen', 'Niet nu'], pt: ['Comprar', 'Agora não'],
  be: [expected.be.buy, expected.be.dismiss], en: [expected.en.buy, expected.en.dismiss],
};

async function openCatalog(browser, server, name) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 }, reducedMotion: 'reduce' });
  await page.goto(`http://127.0.0.1:${server.address().port}/docs/design/catalog.html`);
  await page.locator('#list .item', { hasText: name }).first().click();
  return { page, frame: page.frameLocator('#stage iframe') };
}

async function selectLocale(frame, locale, ready) {
  await frame.locator('#locale').selectOption(locale);
  const phones = frame.locator(`.phone[lang="${locale}"]`);
  await phones.last().waitFor();
  await phones.last().locator(ready).first().waitFor();
  assert.equal(await phones.count(), 2);
}

function phone(frame, theme) {
  return frame.locator(`.phone[data-theme="${theme}"]`);
}

async function namedControls(root) {
  const labels = await root.locator('[aria-label]').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label')));
  assert.ok(labels.length > 0);
  for (const label of labels) {
    assert.ok(label.trim(), 'accessible name must not be empty');
    assert.doesNotMatch(label, /undefined/);
  }
}

async function fallbackStatus(frame, locale) {
  const status = frame.locator('.fallback-status');
  if (locale === 'be' || locale === 'en') assert.equal(await status.isVisible(), false);
  else {
    assert.ok(await status.isVisible(), `${locale}: fallback status is visible`);
    assert.equal(await status.textContent(), 'Draft text: English');
  }
}

test('issue #480: menu, guides and preview labels through the canonical catalog', async t => {
  const chromium = await browserOrSkip(t);
  if (!chromium) return;
  const server = await serve();
  const browser = await chromium.launch();
  t.after(async () => { await browser.close(); server.close(); });

  await t.test('five menu actions have accessible names in both themes', async () => {
    const { page, frame } = await openCatalog(browser, server, 'Галоўнае меню');
    try {
      for (const locale of locales) {
        await selectLocale(frame, locale, '[data-piece][aria-label]');
        for (const theme of themes) {
          const root = phone(frame, theme);
          assert.equal(await root.locator('[data-piece][aria-label]').count(), 5);
          await namedControls(root);
          if (locale === 'be' || locale === 'en') {
            assert.equal(await root.locator('[data-piece="guides"]').getAttribute('aria-label'), locale === 'be' ? 'Гіды' : 'Guides');
          }
        }
      }
    } finally { await page.close(); }
  });

  await t.test('guide filters and no-audio descriptions are readable and language-marked', async () => {
    const { page, frame } = await openCatalog(browser, server, /^Гіды/);
    try {
      await frame.locator('#list').selectOption('long');
      for (const locale of locales) {
        await selectLocale(frame, locale, '.g-card');
        const language = locale === 'be' ? 'be' : 'en';
        const words = expected[language];
        for (const theme of themes) {
          const root = phone(frame, theme);
          const filter = root.locator('[aria-controls$="-filters"]');
          await filter.click();
          const panel = root.locator('.g-filters');
          assert.ok(await panel.isVisible());
          assert.equal(await panel.locator('.chip').innerText(), words.all, `${locale} ${theme}: visible filter name`);
          assert.equal(await filter.getAttribute('aria-label'), words.filter);
          assert.equal(await filter.getAttribute('lang'), language);
          assert.equal(await panel.locator('.chip').getAttribute('lang'), language);
          assert.ok((await panel.locator('p').innerText()).trim());
          assert.equal(await panel.locator('p').getAttribute('lang'), language);
          const noAudio = root.locator('.g-lang .sr span');
          assert.equal(await noAudio.count(), 2);
          for (const label of await noAudio.all()) {
            assert.equal(await label.textContent(), words.none);
            assert.equal(await label.getAttribute('lang'), language);
          }
          const city = root.locator('.g-title span');
          assert.equal(await city.innerText(), language === 'be' ? 'Гданьск' : 'Gdańsk');
          assert.equal(await city.getAttribute('lang'), language);
          await namedControls(root);
          assert.doesNotMatch(await root.locator('.body').textContent(), /undefined/);
        }
        await fallbackStatus(frame, locale);
      }
    } finally { await page.close(); }
  });

  await t.test('paid preview controls, map and expanded stops preserve labels and fallback language', async () => {
    const { page, frame } = await openCatalog(browser, server, "Прэв'ю гіда");
    try {
      await frame.locator('#tags').selectOption('6');
      await frame.locator('#state').selectOption('paid');
      for (const locale of locales) {
        await selectLocale(frame, locale, '.pv-offer');
        const language = locale === 'be' ? 'be' : 'en';
        const words = expected[language];
        for (const theme of themes) {
          const root = phone(frame, theme);
          const offer = root.locator('.pv-offer');
          assert.ok((await offer.locator('h3').innerText()).trim());
          assert.ok((await offer.locator('p').innerText()).trim());
          assert.equal(await offer.locator('.btn').innerText(), offerActions[locale][0]);
          assert.equal(await offer.locator('.pv-quiet').innerText(), offerActions[locale][1]);
          const zoom = root.locator('.pv-zoom');
          assert.equal(await zoom.getAttribute('aria-label'), words.open);
          assert.equal(await zoom.getAttribute('lang'), language);
          const map = root.locator('.pv-map[role="group"]');
          assert.equal(await map.getAttribute('aria-label'), words.map);
          assert.equal(await map.getAttribute('lang'), language);
          for (const marker of await map.locator('[role="img"]').all()) assert.equal(await marker.getAttribute('lang'), locale);
          await zoom.click();
          const full = root.locator('.pv-full');
          assert.equal(await full.locator('.title').innerText(), words.map);
          assert.equal(await full.locator('.title').getAttribute('lang'), language);
          const close = full.locator('.iconbtn');
          assert.equal(await close.getAttribute('aria-label'), words.close);
          assert.equal(await close.getAttribute('lang'), language);
          await close.click();
          const toggle = root.locator('.pv-all');
          assert.equal(await toggle.getAttribute('aria-label'), `${words.show}: 4`);
          assert.equal(await toggle.getAttribute('lang'), language);
          await toggle.click();
          assert.equal(await toggle.getAttribute('aria-label'), words.collapse);
          assert.equal(await toggle.getAttribute('lang'), language);
          const more = root.locator('.pv-more');
          assert.equal(await more.getAttribute('aria-label'), words.show);
          assert.equal(await more.getAttribute('lang'), language);
          await more.click();
          assert.equal(await more.getAttribute('aria-label'), words.collapse);
          assert.equal(await more.getAttribute('lang'), language);
          await namedControls(root);
          assert.doesNotMatch(await root.locator('.body').textContent(), /undefined/);
        }
        await fallbackStatus(frame, locale);
      }
      await frame.locator('#state').selectOption('verify');
      for (const locale of locales) {
        await selectLocale(frame, locale, '.pv-why .t-small');
        const language = locale === 'be' ? 'be' : 'en';
        for (const theme of themes) {
          const hint = phone(frame, theme).locator('.pv-why .t-small');
          assert.equal(await hint.innerText(), language === 'be' ? 'Каб праверыць пакет, патрэбная сетка.' : 'A network connection is needed to check the package.');
          assert.equal(await hint.getAttribute('lang'), language);
        }
        await fallbackStatus(frame, locale);
      }
    } finally { await page.close(); }
  });
});
