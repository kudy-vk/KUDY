// G06.01.a (screens-and-transitions.md — Explore/Guides) — the visual values the City and Guides surfaces
// consume, copied verbatim from the single design source
// docs/design/visual-language.md («Дадатак», the machine JSON block, G06.07
// canon). Only the values these surfaces render live here; the guard in
// test/design-tokens.test.mjs pins this file to the canon — changing a value
// here without the canon turns the suite red. Lives in components/, not
// app/: expo-router treats every app/ file as a route (docs/architecture/19_class_and_module_map.md — the components zone).
export const tokens = {
  colorPaper: '#faf7f2', // color.paper — фон экрана
  colorInk: '#22262b', // color.ink — асноўны тэкст
  colorMuted: '#6b7280', // color.muted — другарадны тэкст і подпісы
  colorAccent: '#1d6b4f', // color.accent — галоўныя дзеянні
  colorAccentInk: '#ffffff', // color.accent-ink — тэкст на акцэнце
  colorCard: '#ffffff', // color.card — фон картак
  colorLine: '#d8d2c6', // color.line — межы картак
  // G06.10.d (docs/agent-tasks/app/G06.10.md — G06.10.d) — палкі вылепленых кнопак: цяменшае нацяжэнне
  // існуючых колераў (канон §2), не новыя брэнд-колеры.
  colorShelfAccent: '#154f3a', // color.shelf.accent — полка вылепленай primary-кнопкі
  colorShelfLine: '#c9c1b1', // color.shelf.line — полка вылепленай звычайнай кнопкі
  // Рашэнне ўладара 2026-10-03 (канон §5) — чытэльны выключаны стан: значэнне
  // супадае з color.muted, але ролі і пары ў каноне свае (тэкст ≥4.5:1, межа
  // ≥3:1 на паперы, §5).
  colorDisabledInk: '#6b7280', // color.disabled-ink — тэкст выключанай кнопкі
  colorDisabledLine: '#6b7280', // color.disabled-line — межа выключанай кнопкі
  colorBadgePaid: '#fdf1d7', // color.badge.paid
  colorBadgeFree: '#e7f2ec', // color.badge.free
  colorBadgeMixed: '#ece7f8', // color.badge.mixed
  // Рашэнні M4/M9 (#252) — мова медальёна: дыск, ручны контур, знак і
  // бурштынавае свячэнне; у цёмнай тэме дыск і знак мяняюцца, контур і
  // свячэнне застаюцца (светлая зона канона).
  colorMedalPaper: '#fff6e0', // color.medal.paper
  colorMedalRim: '#bd852c', // color.medal.rim
  colorMedalInk: '#4a3b2a', // color.medal.ink
  colorMedalGlow: '#f8d580', // color.medal.glow
  colorNoticeBg: '#fdf1d7', // color.notice.bg
  colorNoticeBorder: '#e6c98c', // color.notice.border
  colorErrorBg: '#fdeaea', // color.error.bg
  colorErrorBorder: '#e0a2a2', // color.error.border
  colorHintBg: '#f6faff', // color.hint.bg
  colorHintBorder: '#bcd2f0', // color.hint.border
  colorMap: '#eef3ee', // color.map — фон мапы Побач і Run
  // Рашэнні M12 (#248/#303) — ілюстраваная карта Труймяста «Пра горад»:
  // зоны і лініі на падкладцы малюнка; карта светлая ў абедзвюх тэмах (DT-4).
  colorMapZoneVisit: '#e9973f', // color.map.zone.visit — заліўка зоны «Месцы для наведвання», непразрыстасць 62%
  colorMapZoneStay: '#3f9461', // color.map.zone.stay — заліўка зоны «Зручна спыніцца», непразрыстасць 42%
  colorMapZonePicked: '#9a5d24', // color.map.zone.picked — выбраная зона і кольца выбранай станцыі, бронза без абводкі
  colorMapLineSkm: '#1d6b4f', // color.map.line.skm — лінія і контур станцый SKM
  colorMapLinePkm: '#276c8c', // color.map.line.pkm — лінія і контур станцый PKM (цягнік да аэрапорта)
  colorMapLinePlan: '#6c7520', // color.map.line.plan — пункцір і контур прыпынкаў будучай лініі PKM Południe
  colorMarkerPlaying: '#b3331f', // color.marker.playing
  colorMarkerPlayed: '#1d6b4f', // color.marker.played
  colorMarkerAvailable: '#8a610e', // color.marker.available
  colorMarkerPending: '#646c77', // color.marker.pending
  colorMarkerLocked: '#67707a', // color.marker.locked
  // Issue #216 (M5/M11) — гравюрная панарама Гданьска пад блокам частак карты.
  colorEngrave: '#7a6248', // color.engrave
  colorPanoramaGround: '#faf7f2', // color.panorama.ground
  radiusBase: 10, // radius.base
  markerSize: 34, // size.marker — дыяметр маркера кропкі
  radiusPill: 99, // radius.pill
  spaceS: 8, // space.s
  spaceM: 12, // space.m
  spaceL: 16, // space.l
  dialogMaxWidth: 400, // dialog.max-width — дыялог, гл. visual-language §4
  // APR-10.b (2026-11-02) — кап шырыні кантэнту на акнах ≥600dp
  // (канон content.max-width): радок аднакалончнага цела — у межах мэты
  // 45–75 сімвалаў; двухкалонная сетка гідаў ≥821dp — зафіксаванае
  // выключэнне паводле visual-language.md: картка ≈295dp, радок анатацыі ≈27–29 сімвалаў.
  // Ніжэй за кап стыль без эфекту, таму адзін безумоўны кап на ўсе акны.
  contentMaxWidth: 640, // content.max-width — максімальная шырыня кантэнту
  fontBaseSize: 16, // font.base-size
  fontTitleSize: 18, // font.size-title — памер загалоўка экрана
  // Issue #216 (M11) — загаловак «Куды сёння?» галоўнага экрана (макет menu.html).
  fontMenuTitleSize: 32, // font.size.menu-title
  fontWeightStrong: '600', // font.weight-strong
  fontWeightRegular: '400', // font.weight-regular
  fontBigTextFactor: 1.25, // font.big-text-factor
  // G06.10.b (docs/agent-tasks/app/G06.10.md — G06.10.b) — the font-family mirror: the named per-weight
  // faces the @expo-google-fonts packages export, one family per weight
  // (React Native cannot pick a weight inside a family — the Android
  // workaround). Values are not the canon CSS chains verbatim; the guard
  // pins each entry to its licensed canon family instead (test
  // design-tokens.test.mjs, G06.10.b).
  fontFamilyUi: 'GolosText_400Regular', // font.family-ui
  fontFamilyUiStrong: 'GolosText_600SemiBold', // font.family-ui
  fontFamilyDisplay: 'Alegreya_600SemiBold', // font.family-display
  // Issue #216 (M11): другі выраз сямейства display — рэгулярнае начарканне
  // загалоўка галоўнага экрана (у макеце Alegreya 400). Токен анкераваны да
  // таго ж ліцэнзійнага запіса font.family-display.
  fontFamilyDisplayRegular: 'Alegreya_400Regular', // font.family-display
  fontFamilyDragon: 'Caveat_400Regular', // font.family-dragon
  // G06.10.e (issue #405) — the grain layer opacity over the paper: the
  // canon keeps the approved range in the paperGrain rule, so the guard
  // pins this mirror entry to that range, not to the token value string.
  texturePaperGrainOpacity: 0.05, // texture.paper-grain
} as const;


// #212 — owner-approved M3 dark-chrome values from the darkTheme machine block in
// docs/design/visual-language.md. The light map, marker colors and typography
// deliberately stay unchanged (DT-4); test/design-runtime-theme.test.mjs pins
// every override to the accepted canon. Never invert content imagery.
export const darkTokens = {
  ...tokens,
  texturePaperGrainOpacity: 0.04,
  colorPaper: '#2a1510',
  colorInk: '#f4eadb',
  colorMuted: '#d6c5b0',
  colorAccent: '#8ad4b0',
  colorAccentInk: '#10281d',
  colorCard: '#3a231b',
  colorLine: '#6b4a3d',
  colorShelfAccent: '#63b48e',
  colorShelfLine: '#1a0d0a',
  colorDisabledInk: '#b9a794',
  colorDisabledLine: '#927a6c',
  colorBadgePaid: '#57421f',
  colorBadgeFree: '#2f4234',
  colorBadgeMixed: '#40334e',
  colorMedalPaper: '#3a231b',
  colorMedalInk: '#f4eadb',
  colorNoticeBg: '#4a3618',
  colorNoticeBorder: '#8a733a',
  colorErrorBg: '#4a211b',
  colorErrorBorder: '#9a5046',
  colorHintBg: '#2e2c38',
  colorHintBorder: '#5a5878',
  /* Issue #216 (M5/M11) — панарама ў цёмнай тэме: светлы штрых на цёмным
     глейзе (kit.css [data-theme="dark"] --engrave / --panorama-ground).
     Without inline anchors: the dark overrides are pinned by the runtime
     theme test, not by the light-token guard. */
  colorEngrave: '#c9b59b',
  colorPanoramaGround: '#1e100c',
} as const;

export const darkBackground = {
  cx: '50%', cy: '0%', rx: '130%', ry: '70%',
  stops: [
    { offset: '0%', color: '#4a2519' },
    { offset: '58%', color: '#2a1510' },
    { offset: '100%', color: '#1a0d0a' },
  ],
} as const;

export type ThemeTokens = typeof tokens | typeof darkTokens;

// Дракон (PR #551; DR1/DR3 — docs/design/brand/decisions.md#dragon-option-a):
// тоны прынятага набору даслоўна, без змены значэнняў. Сем анатамічных —
// fill/stroke слаёў прынятай іконкі (assets/kudy-splash/dragon-paths.json,
// README набору); рэшта — фікаваныя тоны арту мака body-options.html (.speech,
// .secret-marker, .shock-mark), у абедзвюх тэмах, што і медальёны меню.
// Канан (visual-language.md) колераў дракона пакуль не мае, таму запісы без
// кананічнага анкера: значэнні трымаюць суіты dragon-overlay — дыджэсты
// слаёў набору і колеры рэндэру. demoPillBg — дэма-хром стужкі трыгераў
// (толькі EXPO_PUBLIC_DEMO_MODE; канон яго не вызначае): тан бурбалкі з
// празрыстасцю.
export const dragonTones = {
  paw: '#a85f35', // лапы
  head: '#743d25', // галава, яе кантур і штрыхы пальцаў
  horn: '#c98945', // рогі
  eyeWhite: '#fcfaf3', // белі вачэй
  pupil: '#432315', // зрачкі
  jaw: '#e4bd8f', // сківіца і падбародак
  outline: '#2e150b', // абводка вачэй і тры роты
  bubble: '#faf7f2', // фон бурбалкі і знака «?!»
  dragonInk: '#743d25', // чарніла рэплік дракона
  markInk: '#8c5b16', // чарніла знакаў
  markerBg: '#fff3c8', // фон знаходкі
  markerRim: '#bd852c', // абводка знаходкі
  markerGlow: '#eec66b', // свячэнне знаходкі
  artShadow: '#332417', // цень бурбалкі і знака
  demoPillBg: 'rgba(250,247,242,0.92)', // фон дэма-піла
} as const;

// Пазнака пазіцыі «Дзе я» на жывой карце Побач: тыя самыя колеры кропкі, што
// ў components/run-native-map.tsx. Канан (visual-language.md) колераў пазнакі
// пазіцыі пакуль не мае, таму запісы без кананічнага анкера — правіла лінта
// «колер — толькі токен» трымае літаралы ў гэтым файле.
export const mapPositionTones = {
  fill: '#1677d2', // заліўка кропкі
  halo: '#ffffff', // абводка кропкі
} as const;
