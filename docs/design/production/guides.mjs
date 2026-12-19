// «Гіды» of a city (route app/city/[id]/guides.tsx): the list of published
// guides, each exactly once, in the catalogue order. Layout follows the
// owner-reviewed proposal brand/outputs/GUIDES-catalog: back arrow, the route
// sign, the city name and the filter icon in the top bar; a card with a 64×64
// photo place, a short annotation, text and audio languages and the access
// tag; the ad zone under the list.
import { adZone, el, icon, iconButton, mountBoard, panorama, plainLabel, resolveDraftString, topbar, walkButton } from './kit.mjs';

import { vignetteSvg } from './polish-enhancers.mjs';

const ownerReview = window.location.hash === '#owner-217';
if (ownerReview) {
  document.documentElement.dataset.guidesReview = '217';
  document.documentElement.dataset.headerReview = '214';
}

const IDS = {
  back: 'native.chrome.backToCity',
  guides: 'native.chrome.guidesLink',
  walk: 'native.chrome.walk',
  cache: 'native.chrome.validCache',
  empty: 'native.chrome.textLocaleEmpty',
  text: 'native.nearby.textLabel',
  audio: 'native.nearby.audioLabel',
  free: 'native.chrome.access.free',
  paid: 'native.chrome.access.paid',
  mixed: 'native.chrome.access.mixed',
};

// New strings of this screen. The app has no records for them yet; these are
// proposals that need a native-speaker review before they enter the contract.
// CITY repeats the proposal of the main menu screen (menu.mjs).
const CITY = {
  be: 'Гданьск', en: 'Gdańsk', uk: 'Гданськ', de: 'Danzig', es: 'Gdansk',
  fr: 'Gdańsk', cs: 'Gdaňsk', sv: 'Gdańsk',
};
const FILTERS = {
  be: 'Фільтры', en: 'Filters', uk: 'Фільтри', de: 'Filter', es: 'Filtros',
  fr: 'Filtres', cs: 'Filtry', sv: 'Filter',
};
const ALL_GUIDES = {
  be: 'Усе гіды', en: 'All guides', uk: 'Усі гіди', de: 'Alle Guides', es: 'Todas las guías',
  fr: 'Tous les guides', cs: 'Všichni průvodci', sv: 'Alla guider',
};
const FILTERS_NOTE = {
  be: 'Катэгорыі яшчэ вызначаюцца. Пакуль паказваюцца ўсе гіды.',
  en: 'Categories are still being defined. All guides are shown for now.',
  uk: 'Категорії ще визначаються. Поки що показано всі гіди.',
  de: 'Die Kategorien werden noch festgelegt. Vorerst werden alle Guides angezeigt.',
  es: 'Las categorías aún se están definiendo. Por ahora se muestran todas las guías.',
  fr: 'Les catégories sont encore en cours de définition. Pour l’instant, tous les guides sont affichés.',
  cs: 'Kategorie se teprve připravují. Zatím se zobrazují všichni průvodci.',
  sv: 'Kategorierna håller på att tas fram. Tills vidare visas alla guider.',
};
// What a screen reader hears where the card shows a dash: no audio published.
const POINTS = { be: 'Кропкі', en: 'Stops', uk: 'Точки', de: 'Stationen', es: 'Paradas', fr: 'Étapes', cs: 'Zastávky', sv: 'Stopp' };
const WITH_AUDIO = { be: 'З аўдыё', en: 'With audio', uk: 'З аудіо', de: 'Mit Audio', es: 'Con audio', fr: 'Avec audio', cs: 'S audiem', sv: 'Med ljud' };
const NO_AUDIO = {
  be: 'няма', en: 'none', uk: 'немає', de: 'keins', es: 'no hay', fr: 'aucun', cs: 'není', sv: 'saknas',
};

// The real guide: its title and description are read from the catalogue, not
// restated; its access type follows content/discovery/route.json. Languages are test values.
const response = await fetch(new URL('../../../content/discovery/discovery.json', import.meta.url));
if (!response.ok) throw new Error(`discovery.json: ${response.status}`);
const offer = (await response.json()).offers.find((entry) => entry.ref.kind === 'guide');
const route = ownerReview ? await fetch(new URL('../../../content/discovery/route.json', import.meta.url)).then(response => {
  if (!response.ok) throw new Error('route.json: ' + response.status);
  return response.json();
}) : null;
const REAL = {
  id: offer.ref.route_id,
  title: offer.localized.title,
  summary: offer.localized.summary,
  access: 'paid',
  text: ['be', 'en'],
  audio: ['be'],
  duration: offer.estimated_duration,
  points: route?.route_id === offer.ref.route_id && route.version === offer.ref.version && Array.isArray(route.stops) ? route.stops.length : null,
};
// Synthetic cards for the long list; every one says it is a test card.
const TEST = [
  { id: 'test-long-title', title: 'Тэставы маршрут з доўгай назвай пра вежы, брамы, масты і гісторыі старога Гданьска', summary: 'Сінтэтычнае апісанне для праверкі вузкага экрана і буйнога тэксту.', access: 'free', text: ['be', 'en'], audio: [] },
  { id: 'test-paid', title: 'Тэставы платны маршрут: брамы і масты', summary: 'Сінтэтычнае апісанне для праверкі платнага стану: дзве кропкі адкрытыя, дзве пад замком.', access: 'paid', text: ['be', 'en'], audio: ['be', 'en'] },
  { id: 'test-no-summary', title: 'Тэставы маршрут без апісання', summary: '', access: 'mixed', text: ['be'], audio: ['be'] },
  { id: 'test-three-languages', title: 'Тэставы маршрут на трох мовах', summary: 'Сінтэтычная картка: тэкст на трох мовах, аўдыё на дзвюх.', access: 'free', text: ['be', 'en', 'uk'], audio: ['be', 'en'] },
  { id: 'test-short', title: 'Тэставы кароткі маршрут', summary: 'Сінтэтычная картка для праверкі пракруткі доўгага спіса.', access: 'paid', text: ['be'], audio: [] },
];

// Content keeps its own language: the interface language picks a translation
// only where the catalogue has one.
const pick = (value, locale) => (typeof value === 'string' ? value : value[locale] ?? value.be);

function guideCard(guide, { state, strings, say, theme, draft }) {
  const title = pick(guide.title, state.locale), summary = pick(guide.summary, state.locale);
  const access = strings[IDS[guide.access]];
  const langsId = `${theme}-${guide.id}-langs`;
  const languages = (iconName, label, codes) => {
    const none = codes.length ? null : draft(NO_AUDIO);
    return el('span', { className: 'g-lang' },
      icon(iconName, 16),
      el('span', { className: 'sr' }, `${label}: `,
        none ? el('span', { lang: none.language, textContent: none.value }) : null),
      codes.length ? (ownerReview ? codes.map(code => code.toUpperCase()).join(' · ') : codes.join(', ')) : Object.assign(el('span', { textContent: '—' }), { ariaHidden: 'true' }));
  };
  const pointLabel = ownerReview ? draft(POINTS) : null;
  const facts = ownerReview ? el('span', { className: 'g-facts t-secondary' },
    guide.duration ? el('span', { className: 'g-fact' }, icon('clock', 14),
      String(guide.duration.min_minutes) + '–' + String(guide.duration.max_minutes) + ' ' + strings['native.nearby.durationUnit']) : null,
    Number.isInteger(guide.points) ? el('span', { className: 'g-fact', lang: pointLabel.language },
      icon('map-pin', 14), pointLabel.value + ': ' + guide.points) : null) : null;
  if (facts && !facts.childElementCount) facts.hidden = true;
  const name = el('span', { className: 'g-name t-display', textContent: title });
  const image = ownerReview ? el('span', { className: 'g-photo' }, vignetteSvg()) :
    state.photo === 'yes' ? el('span', { className: 'g-photo' }, icon('image', 20)) : null;
  if (ownerReview && guide.photoUrl) {
    const photo = el('img', { alt: '' });
    photo.addEventListener('load', () => image.replaceChildren(photo), { once: true });
    photo.src = guide.photoUrl;
  }
  const card = el('button', { className: 'card g-card', type: 'button' },
    el('span', { className: 'g-head' },
      image,
      ownerReview ? el('span', { className: 'g-heading' }, name, facts) : name),
    summary ? el('span', { className: 'g-summary', textContent: summary }) : null,
    el('span', { className: 'g-meta' },
      el('span', { className: 'g-langs t-secondary', id: langsId },
        languages('book-open', strings[IDS.text], guide.text),
        languages('headphones', strings[IDS.audio], guide.audio)),
      el('span', { className: `tag ${guide.access}`, textContent: access })));
  // As in the app: the name carries the guide and its access; languages follow as a description.
  card.setAttribute('aria-label', `${title}, ${access}`);
  card.setAttribute('aria-describedby', langsId);
  if (ownerReview && facts && !facts.hidden) {
    facts.id = langsId + '-facts';
    card.setAttribute('aria-describedby', facts.id + ' ' + langsId);
  }
  card.addEventListener('click', () => say(`Адкрываецца прэв'ю гіда «${title}» → /route/${guide.id}?from=rubric. Націск нічога не купляе і не пачынае прагулку.`));
  return el('li', {}, card);
}

const headerReview = window.location.hash === '#header-214';

if (ownerReview) document.querySelector('.board').append(el('p', { className: 'lead', textContent: 'Зацверджаны макет #217. Маршрут з аўтарскіх даных (не апублікаваны); мовы і доўгі спіс — тэставыя. Сапраўднага фота пакуль няма. Фільтры: усе, бясплатныя, з аўдыё.' }));

await mountBoard({
  controls: [
    { id: 'list', label: 'Спіс', options: [['one', 'Адзін маршрут'], ['long', 'Доўгі спіс'], ['cache', 'З кэша'], ['nolang', 'Няма гідаў на мове']] },
    ...(!ownerReview ? [{ id: 'photo', label: 'Фота', options: [['yes', 'Месца для фота'], ['no', 'Без фота']] }] : []),
    { id: 'ad', label: 'Банер', options: [['loaded', 'Загрузіўся'], ['none', 'Не загрузіўся']] },
    { id: 'walk', label: 'Прагулка', options: [['no', 'Не ідзе'], ['yes', 'Ідзе'], ...(ownerReview ? [['paused', 'Прыпыненая']] : [])] },
  ],
  stringIds: [...Object.values(IDS), ...(headerReview || ownerReview ? ['native.chrome.back'] : []), ...(ownerReview ? ['native.chrome.guidesSection', 'native.nearby.durationUnit'] : [])],
  build({ body, state, strings, say, theme, markFallback }) {
    const locale = state.locale;
    const draft = (values) => {
      const resolved = resolveDraftString(values, locale);
      if (resolved.language !== locale) markFallback(resolved.language);
      return resolved;
    };
    const city = ownerReview ? null : draft(CITY);
    const context = { state, strings, say, theme, draft };

    const guides = { one: [REAL], long: [REAL, ...TEST], cache: [REAL], nolang: [] }[state.list];
    const options = ownerReview ? [
      { label: draft(ALL_GUIDES), predicate: () => true },
      { label: { value: strings[IDS.free], language: locale }, predicate: guide => guide.access === 'free' },
      { label: draft(WITH_AUDIO), predicate: guide => guide.audio.length > 0 },
    ] : [];
    const available = options.filter((option, index) => {
      const count = guides.filter(option.predicate).length;
      return index === 0 || (count > 0 && count < guides.length);
    });
    const canFilter = !ownerReview || available.length > 1;
    // The historical version retains its original placeholder for comparison.
    const allLabel = draft(ALL_GUIDES);
    const note = ownerReview ? null : draft(FILTERS_NOTE);
    const filterLabel = draft(FILTERS);
    const all = el('button', { className: 'chip', type: 'button', lang: allLabel.language, textContent: allLabel.value });
    all.setAttribute('aria-pressed', 'true');
    all.addEventListener('click', () => say('Фільтр «Усе гіды» ўжо выбраны: іншых катэгорый пакуль няма.'));
    const panel = el('div', { className: 'g-filters', id: `${theme}-filters`, hidden: true },
      ...(ownerReview ? [] : [all, el('p', { className: 't-secondary', lang: note.language, textContent: note.value })]));
    const filter = iconButton('sliders-horizontal', filterLabel.value, () => {
      panel.hidden = !panel.hidden;
      filter.setAttribute('aria-expanded', String(!panel.hidden));
      fit();
      say(panel.hidden ? 'Фільтры схаваныя.' : ownerReview ? 'Адкрыліся фільтры.' : 'Адкрыліся фільтры: месца пад будучыя катэгорыі каталога.');
    });
    filter.lang = filterLabel.language;
    filter.setAttribute('aria-expanded', 'false');
    filter.setAttribute('aria-controls', panel.id);

    const bar = topbar({
      title: ownerReview ? strings['native.chrome.guidesSection'] : headerReview ? plainLabel(strings[IDS.guides]) : city.value,
      backLabel: headerReview || ownerReview ? strings['native.chrome.back'] : strings[IDS.back],
      onBack: () => say('Назад: вяртанне ў горад, на галоўны экран.'),
      right: [...(canFilter ? [filter] : []), ...(state.walk === 'yes' || (ownerReview && state.walk === 'paused') ? [walkButton(strings[IDS.walk], () => say(`Вяртанне да бягучай прагулкі («${strings[IDS.walk]}»); гучанне не спыняецца.`))] : [])],
    });
    const heading = bar.querySelector('.title');
    if (!headerReview && !ownerReview) {
      heading.classList.add('g-title');
      heading.replaceChildren(icon('route', 18), el('span', { lang: city.language, textContent: city.value }));
      heading.setAttribute('aria-label', `${plainLabel(strings[IDS.guides])} · ${city.value}`);
    }

    const scroller = el('div', { className: 'scroll g-scroll' });
    if (state.list === 'cache') {
      const cache = el('p', { className: 'notice g-cache' }, icon('wifi-off', 18), strings[IDS.cache]);
      cache.setAttribute('role', 'status');
      scroller.append(cache);
    }
    if (state.list === 'nolang') scroller.append(el('p', { className: 'g-empty', textContent: strings[IDS.empty] }));
    const list = el('ul', { className: 'g-list' }, ...guides.map((guide) => guideCard(guide, context)));
    if (guides.length) scroller.append(list);
    if (ownerReview && canFilter) {
      const chips = available.map((option, index) => {
        const chip = el('button', { className: 'chip', type: 'button', lang: option.label.language, textContent: option.label.value });
        chip.setAttribute('aria-pressed', String(index === 0));
        chip.addEventListener('click', () => {
          chips.forEach(node => node.setAttribute('aria-pressed', String(node === chip)));
          list.replaceChildren(...guides.filter(option.predicate).map(guide => guideCard(guide, context)));
          fit();
        });
        return chip;
      });
      panel.append(...chips);
    }

    // Without a network no ad arrives, so the cached list also takes the ad's room.
    const ad = adZone(state.ad === 'loaded' && state.list !== 'cache');
    ad.classList.add('g-ad');
    body.append(bar, ...(canFilter ? [panel] : []), scroller, ad);

    // A short list leaves free room; the panorama fills it only when it fits whole.
    const rest = el('div', { className: 'g-rest' }, panorama());
    function fit() {
      rest.remove();
      const used = [...scroller.children].reduce((sum, child) => sum + child.offsetHeight + 16, 0);
      if (ownerReview) {
        scroller.append(rest);
        if (scroller.scrollHeight > scroller.clientHeight || list.children.length === 0) rest.remove();
      } else if (scroller.clientHeight - used >= 150) scroller.append(rest);
    }
    fit();
  },
});
