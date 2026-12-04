# Інтэграцыя дракона варыянту А паверх меню

*2026-11-30 by Showboat 0.6.1*

Абраны ўладальнікам варыянт А ([рашэнне DR1, 2026-11-29](../design/brand/decisions.md#dragon-option-a);
галава + дзве лапы з-пад яе) убудаваны ў
мабільнае прыкладанне як анімацыя **паверх галоўнага экрана**: адзін `Svg`
з агульным `viewBox="0 0 1024 1024"`, слоі ў парадку маніфеста (рот у
сваім слоце паміж сківіцай і абводкай вачэй, лапы апошнімі), адзін знешні
кантэйнер рухае ўсю фігурку, рот пераключаецца паміж трыма выразамі, словы
жывуць у згенераваным каталогу `native.dragon` (43 лакаляў) і малююцца
асобна ад SVG у Caveat. Чатыры рэакцыі з макета: з'яўленне знізу,
цікаўнасць справа (люстэрка), радасць (буйны план) і нечаканы сакрэт
(знаходка → дракон → адкат і здзіўленне → рэпліка). Накладка не рухае
экран і не перахоплівае націсканні (`pointerEvents="none"`); без лап
падбародак застаецца суцэльным; гадзіннік кадраў належыць самому мацаванню —
экран меню не перарэндэрыцца на кожны кадр. Скрынкі фігуркі стаяць дзе ў
маце: «цікаўнасць» і «сакрэт» пры правым краі экрана, з выразаным бокам,
і да свайго ўводу цалком схаваныя.

## Контрактная праверка (jest)

```bash
npx jest components/dragon-overlay.test.tsx app/dragon-overlay.test.tsx app/dragon-overlay-menu.test.tsx 2>&1 | grep -E "Tests:|Suites:"
```

```output
Test Suites: 3 passed, 3 total
Tests:       33 passed, 33 total
```

Анатамія і рух закраплены тэстамі: дадзеныя слаёў і ротаў — даслоўная
копія прынятага набору (дыджосты частак), адзін Svg з viewBox маніфеста,
пераўтварэнне іканкавай прастары зыходнага SVG, парадак
слаёў у рэальным SVG-дрэве (рот паміж сківіцай і абводкай, лапы апошнімі),
дзве лапы, суцэльны падбародак без лап (контур замацаваны літаралам
прынятага набору), тры роты і люстэрка кожнай сцэны, скрынкі фігуркі па
маце 344×618 і схаваны старт уводаў справа, біты макета (знаходка 150 мс,
дракон 620 мс, здзіўленне 1150 мс, рэпліка 1520 мс), sampling-вокны,
трыманне і выхад, мацаванне пад паменшаным рухам, бурбалка над галавой ва
ўсіх сцэнах, трыгер-крама, pointerEvents="none", абсалютнае мацаванне і
доступнасць (фігурка — не элемент доступу, знакі схаваныя ад чытальніка).
Поўны пералік правіл накладкі з тэстам, які падае на адкат, — у табліцы
ніжэй.

## Правілы накладкі ↔ тэст, які падае на адкат

Кожнае правіла накладкі, запісанае ў каментарах кампанента, кантролера і
дэма-стужкі, у рашэннях уладара (DR1–DR3), у прынятым маце руху
(`body-options.html`) і ў кантролях канона рэпорта design-QA, праверана
мутацыяй: у часовай копіі рэпо правіла адкатвалася адной правай у кодзе,
праганяліся тры суіты дракона, файл вяртаўся. Для кожнай мутацыі ніжэй
названы тэст, які падае на чаканым сцвярджэнні; мутацый, якія праходзяць усе
суіты, няма. Правілы, якія адной правай не выражаюцца: экран-гаспадар не
рэндэрыцца на кадры накладкі — яго трымае лічыльнік рэндэраў у тэсце
мацавання; словы па-за SVG і па-за люстэркавай групай — іх трымаюць тыпы
(`View` не бывае дзіцем `G` з `react-native-svg`).

Пазначэнні суітаў: **К** — `components/dragon-overlay.test.tsx`,
**М** — `app/dragon-overlay.test.tsx`, **Э** — `app/dragon-overlay-menu.test.tsx`.

**Анатомія фігуркі (DR1 — варыянт А: галава і дзве лапы)**

| Правіла (дзе запісана) | Мутацыя ў часовай копіі | Тэст, які падае |
|---|---|---|
| Адзін `Svg` з агульным viewBox маніфеста (0 0 1024 1024): слаі не могуць маштабавацца асобна — загаловак `components/dragon-overlay.tsx`; каментар `DragonFigure` | M23 — viewBox маніфеста заменены | К «the figure is one Svg with the manifest viewBox and the…» |
| Лапы — апошнія ў парадку маніфеста — загаловак кампанента; README набору | M26 — лапы не апошнія ў маніфесце | К «the figure is one Svg with the manifest viewBox and the…» |
| Парадак слаёў маніфеста: рогі, падбародак, твар, вочы, сківіца, абводка вачэй — маніфест набору; загаловак кампанента | M02 — рогі перастаўлены | К «the figure is one Svg with the manifest viewBox and the…»; К «the rendered nodes follow the manifest order…»; К «the icon-space layers carry the source SVG's conversion…» |
| Рот мацуецца ў свой слот — пасля сківіцы, пад абводкай вачэй — каментар `DRAGON_MOUTH_AFTER` | M01 — рот пасля абводкі вачэй | К «the rendered nodes follow the manifest order…»; К «the icon-space layers carry the source SVG's conversion…» |
| Тры роты: усмешка, адкрыты, шок — загаловак кампанента | M20 — рот-шок заменены шляхам | К «every layer and mouth is the accepted set's data,…»; К «the mouth switches between the three prepared…»; К «every scene carries its mockup mouth…»; Э «the demo build shows the trigger row and plays the…» |
| Кожная сцэна са сваім ротам: з'яўленне — усмешка, цікаўнасць і радасць — адкрыты, сакрэт — шок — загаловак кампанента (чатыры сцэны мака) | M30 — сакрэт з адкрытым ротам | К «every scene carries its mockup mouth…»; Э «the demo build shows the trigger row and plays the…» |
| «Цікаўнасць» — люстэркавая галава — загаловак кампанента | M29 — цікаўнасць без люстэрка | К «every scene carries its mockup mouth…»; Э «the demo build shows the trigger row and plays the…» |
| Люстэрка перагортае ўсю фігурку разам — каментар групы `dragon-mirror` | M19 — люстэрка выключана | К «the mirror flips the whole figure as one group»; К «every scene carries its mockup mouth…»; Э «the demo build shows the trigger row and plays the…» |
| Адзін знешні кантэйнер рухае ўсю фігурку — галава, рот і лапы не раз'язджаюцца — загаловак кампанента; каментар кантэйнера `dragon-figure` | M24 — фігурка без трансфарма кантэйнера | М «one frame re-renders the pose container alone…»; М «the auto-hide waits for the exit to finish and unmounts…»; М «the mount answers reduced motion with the final pose…»; Э «the overlay clock moves the peek and auto-dismisses at…» |
| Дзве лапы, без рук і крылаў (буйны план) — README набору (anatomy note) | M27 — трэцяя лапа | К «the figure is one Svg with the manifest viewBox and the…»; К «the rendered nodes follow the manifest order…»; К «the mouth switches between the three prepared…»; К «the icon-space layers carry the source SVG's conversion…»; Э «the demo build shows the trigger row and plays the…» |
| Лапы пропускаюцца разам — загаловак кампанента | M25 — правая лапа застаецца без лапак | К «the rendered nodes follow the manifest order…»; К «the chin stays solid without paws and the legs both…»; К «the head-only overlay renders the figure without legs…»; Э «the demo build shows the trigger row and plays the…» |
| Падбародак суцэльны: адзін замкнёны контур без выраза — README набору; каментар слаёў лапак | M03 — выраз у падбародку | К «the chin stays solid without paws and the legs both…»; К «every layer and mouth is the accepted set's data,…»; К «the head-only overlay renders the figure without legs…» |
| Слаі з іканкавай прастары нясуць пераўтварэнне зыходнага SVG даслоўна (зрух + перагортванне + маштаб 0.2); слаі, намаляваныя ў скрынцы 1024, — без яго — загаловак `components/dragon-overlay-paths.ts`; маніфест `assets/kudy-splash/dragon-paths.json` | M63 — перагортванне ў пераўтварэнні іканкавай прастары прыбранае (scale 0.2 -0.2 → 0.2 0.2); M63b — зрух у пераўтварэнні іканкавай прастары прыбраны (translate 0 1024 → 0 0) | К «every layer and mouth is the accepted set's data,…»; К «the icon-space layers carry the source SVG's conversion…» |
| Дадзеныя слаёў і ротаў — даслоўная копія кампанентаў прынятага набору: кожны кантур, тон і таўшчыня абводкі — загаловак `components/dragon-overlay-paths.ts`; файлы набору `option-a-components/*.svg` | M94 — кантур твару зменены (адна лічба ў d); M95 — тон сківіцы заменены (#e4bd8f→#ff00ff); M96 — таўшчыня абводкі вачэй 45→40; M97 — колер зрачкаў заменены (#432315→#000000); M98 — кантур усмешкі зменены (адна лічба ў d) | К «every layer and mouth is the accepted set's data,…» |

**Сцэны і рытм мака (DR2 — названыя анімацыі)**

| Правіла (дзе запісана) | Мутацыя ў часовай копіі | Тэст, які падае |
|---|---|---|
| Скрынкі фігуркі стаяць дзе ў маце: левы край −37, 145, па цэнтры, 128 пры шырыні 344 — і маштабуюцца з шырынёй экрана — маца `body-options.html`; каментар `FIGURE_ANCHORS`, `dragonFigureBox` | M04 — старое мацаванне фігуркі; M04b — скрынка фігуркі не маштабуецца з шырынёй экрана (фіксацыя на 344) | К «the figure boxes sit where the mockup puts them and the…»; К «the bubble hugs the figure…»; Э «the demo build shows the trigger row and plays the…» |
| Адметкі аднизу — маца (сакрэт 85/618) — каментар «Scene geometry» | M37 — сакрэт на адметцы аднизу 0 | К «the bubble hugs the figure…» |
| З'яўленне і радасць выглядваюць знізу — загаловак кампанента | M28 — уводы збоку замест знізу | К «invite peeks from below on the mockup's beat and…» |
| Офсеты ўводу — мака: знізу (−55, 220), увод сакрэту (240, −35); «цікаўнасць» — 210, 22 — каментар `PEEK_UP_FROM`, `RECOIL_FROM`; мака `peek-up`, `secret-recoil` | M54 — офсет уводу знізу зменены (220→200); M54b — офсет уводу сакрэту зменены (−35→−25) | К «invite peeks from below on the mockup's beat and…»; К «the secret chain plays the mockup's beats…» |
| Уводы справа стартуюць цалкам за экранам — каментар `PEEK_RIGHT_FROM`; дэма | M38 — увод цікаўнасці скарочаны | К «curious enters from the right on its own beat»; К «the figure boxes sit where the mockup puts them and the…» |
| Біт знаходкі — 0,15 с — загаловак кампанента; каментар `dragonFramePose` | M05 — біт знаходкі 150→160 | К «the secret chain plays the mockup's beats…»; К «the reaction exits after its hold and the sample…»; К «every moving moment of every reaction gets its next…»; К «the marks' rendered opacity and scale follow the model…» |
| Біт дракона — 0,62 с — тамсама | M31 — біт дракона 620→640 | К «the secret chain plays the mockup's beats…» |
| Біт здзіўлення — 1,15 с — тамсама | M32 — біт здзіўлення 1150→1200 | К «the secret chain plays the mockup's beats…» |
| Біт рэплікі — 1,52 с — тамсама | M33 — біт рэплікі 1520→1560 | К «the secret chain plays the mockup's beats…» |
| Словы прыходзяць сваім бітам пасля ўводу — тэст «invite peeks…»; загаловак кампанента | M53 — біт маўлення ўводаў 720→1000 | К «invite peeks from below on the mockup's beat and…»; К «curious enters from the right on its own beat»; К «cheer uses the bigger plan from below»; К «the reaction exits after its hold and the sample…» |
| Пасля ўводу фігурка дыхае — загаловак кампанента | M52 — дыханне прыбранае | К «invite peeks from below on the mockup's beat and…»; К «cheer uses the bigger plan from below» |
| Ключавыя кадры адкату сакрэту: 40 % — пасадка ў нуль, 65 % — паза спачынку (−12, 7, −9°, 1.1), 100 % — канцовая паза (−7, 4, −5°, 1.05) — каментар `RECOIL_REST`; мака `secret-recoil` | M64 — ключавы кадр адкату 40→25 %; M64b — паза спачынку адкату зменена (−12→−14); M64c — канцовая паза адкату зменена (−5°→−6°) | К «the secret chain plays the mockup's beats…»; К «reduced motion keeps the final pose with everything…» |
| Стрыбок знакаў (pop-mark): непразрыстасць і маштаб 0 → 1.25 на 70 % → 1 — каментар `popScale`; мака `pop-mark` | M65 — стрыбок знака: пік 70→50 %; M65b — непразрыстасць знака завяршаецца на 50 %, не на 70 % | К «the secret chain plays the mockup's beats…»; К «the marks' rendered opacity and scale follow the model…» |
| Дзе поза рухаецца — наступны кадр не далей чым за 32 мс; стацыянарнае ўтрымліванне пераскокваецца — каментар вокнаў выбаркі | M06 — старыя вокны выбаркі | К «the reaction exits after its hold and the sample…»; К «every moving moment of every reaction gets its next…» |
| Знак знаходкі рэндэрыцца толькі ў ланцугу сакрэту — каментар маркера | M56 — знаходка рэндэрыцца ва ўсіх рэакцыях | М «the mount renders the overlay and stays…»; Э «the demo build shows the trigger row and plays the…» |
| Знаходка — на 19 % шырыні і 58 % вышыні экрана — маца `.secret-marker` | M66 — знаходка вышэй, чым у маце (58→50 % вышыні); M66b — знаходка правей, чым у маце (19→29 % шырыні) | К «the marks sit on the mockup's spots and keep the…» |
| «?!» — 13 px ад правага краю і 350 px аднизу — маца `.shock-mark` | M67 — «?!» ніжэй, чым у маце (350→300 аднизу) | К «the marks sit on the mockup's spots and keep the…» |
| «?!» нахілены на 14° — маца `.shock-mark` | M68 — нахіл «?!» прыбраны (14→0°) | К «the marks' rendered opacity and scale follow the model…» |
| Непразрыстасць знаходкі — з мадэлі кадра — стылі маркера | M69 — непразрыстасць знаходкі замацавана на 1 | К «the marks' rendered opacity and scale follow the model…» |
| Маштаб знаходкі — з мадэлі кадра — тамсама | M70 — маштаб знаходкі замацаваны на 1 | К «the marks' rendered opacity and scale follow the model…» |
| Непразрыстасць «?!» — з мадэлі кадра — тамсама | M71 — непразрыстасць «?!» замацавана на 1 | К «the secret stage renders follow the frame time…»; К «the marks' rendered opacity and scale follow the model…» |
| Маштаб «?!» — з мадэлі кадра — тамсама | M72 — маштаб «?!» замацаваны на 1 | К «the marks' rendered opacity and scale follow the model…» |
| Трыманне: сцэна цалком на экране да пачатку выхаду — канстанта `EXIT_AT_MS`; каментар мацавання | M51 — трыманне скарочана 5200→4000 | К «the reaction exits after its hold and the sample…» |
| Выхад: згасанне — design-QA рэпорт (выходная анімацыя) | M59 — выхад без згасання | М «the auto-hide waits for the exit to finish and unmounts…»; К «the reaction exits after its hold and the sample…» |
| Выхад: зрух долу — тамсама | M50 — выхад без падзення | М «the auto-hide waits for the exit to finish and unmounts…»; К «the reaction exits after its hold and the sample…» |
| Выхад: непразрыстасць кораня накладкі — з мадэлі кадра — каментар кораня накладкі | M93 — непразрыстасць кораня накладкі замацавана на 1 (згасанне не даходзіць) | М «the auto-hide waits for the exit to finish and unmounts…» |
| Выхад: падзенне даходзіць да кантэйнера фігуркі — каментар кантэйнера `dragon-figure` | M92 — падзенне на выхадзе не даходзіць да кантэйнера фігуркі | М «the auto-hide waits for the exit to finish and unmounts…» |
| Аўтасхаванне: на поўнай працягласці мацаванне выклікае dismiss — пасля выхаду, не на яго пачатку — загаловак кантролера; каментар мацавання | M07 — аўтасхаванне выключана; M90 — аўтасхаванне на пачатку выхаду (поўная працягласць → EXIT_AT_MS) | М «the auto-hide waits for the exit to finish and unmounts…»; М «the mount answers reduced motion with the final pose…»; Э «the overlay clock moves the peek and auto-dismisses at…» |

**Паменшаны рух**

| Правіла (дзе запісана) | Мутацыя ў часовай копіі | Тэст, які падае |
|---|---|---|
| Мадэль адразу дае фінальную позу без праляту — загаловак кампанента; README набору | M08 — reduced-галіна мадэлі выключана | М «the mount answers reduced motion with the final pose…»; К «reduced motion keeps the final pose with everything…» |
| Налада сістэмы даходзіць да мацавання (`useReducedMotion` → проп → гадзіннік) — каментар мацавання (#575) | M09 — праводка reduceMotion у мацаванні | М «the mount answers reduced motion with the final pose…» |
| Гадзіннік мацавання не кадруе: ніводнага рэндэра кадра за ўсю рэакцыю — каментар галіны ў `useDragonOverlayClock` | M73 — галіна паменшанага руху ў гадзінніку выдаленая (гадзіннік кадруе) | М «the mount answers reduced motion with the final pose…» |

**Бурбалка, словы і доступнасць (DR3, канон шрыфтоў)**

| Правіла (дзе запісана) | Мутацыя ў часовай копіі | Тэст, які падае |
|---|---|---|
| Бурбалка прывязана да скрынкі фігуркі, а не да доляй экрана — `docs/design/brand/decisions.md` DR3; каментар `SPEECH_ANCHORS` | M44 — бурбалка па долях экрана | К «the bubble hugs the figure…» |
| Бурбалка сакрэту — злёгку над галавой — DR3; каментар `SPEECH_ANCHORS` | M45 — бурбалка сакрэту адарвана ад галавы | К «the bubble hugs the figure…» |
| Бурбалка радасці — злёгку над галавой — DR3; каментар `SPEECH_ANCHORS` | M47 — бурбалка радасці прылягае да галавы | К «the bubble hugs the figure…» |
| Бурбалка справа ад фігуркі мацуецца левым краем — каментар `SPEECH_ANCHORS` | M46 — левы анкер бурбалкі з'яўлення зрушаны | К «the bubble hugs the figure…» |
| Бурбалка злева ад фігуркі мацуецца правым краем — тамсама | M18b — правы край бурбалкі цікаўнасці зрушаны | К «the bubble hugs the figure…» |
| Шырына бурбалкі — маца: левы край у 17u і 18u ад краю экрана — каментар каля `speechRight` | M18 — шырына бурбалкі сакрэту 210→240 | К «the bubble hugs the figure…» |
| Тон бурбалкі — фікаваны святлы тон прынятага арту, незалежны ад тэмы — каментар тонаў; design-QA (кантролі канона) | M49 — тон бурбалкі заменены | К «the marks sit on the mockup's spots and keep the…»; К «the bubble rises into its place and carries its tail…»; К «the bubble hugs the figure…» |
| Рэпліка ўсплывае: зрух бурбалкі — узлёт з мадэлі (9u → 0 за 350 мс) — каментар `SpeechBubble`; мака `say` | M74 — узлёт рэплікі на ўзроўні рэндэру прыбраны (translateY 0) | К «the bubble rises into its place and carries its tail…» |
| Хвосцік бурбалкі — трыкутнік у тоне бурбалкі пад левым краем (25u ад яго, 8u ніжэй) — каментар `SpeechBubble`; мака `.speech::after` | M75 — хвосцік бурбалкі прыбраны; M76 — хвосцік бурбалкі ў чужым тоне; M77 — хвосцік бурбалкі зрушаны да правага краю (25→250u); M78 — форма хвосціка заменена | М «one frame re-renders the pose container alone…»; К «the bubble rises into its place and carries its tail…» |
| Чарніла маўлення — `#743d25` — маца `.speech` | M80 — тон чарніла маўлення заменены (#743d25→#0000ff) | М «the mount renders the overlay and stays…» |
| Чарніла знакаў — `#8c5b16` — каментар тонаў; маца `.secret-marker` | M79 — тон чарніла знакаў заменены (#8c5b16→#0000ff) | К «the marks sit on the mockup's spots and keep the…» |
| Фон знаходкі — `#fff3c8` — каментар тонаў; design-QA (кантроль 2: шэсць тонаў) | M83 — тон фону знаходкі заменены (#fff3c8→#ff00ff) | К «the marks sit on the mockup's spots and keep the…» |
| Абводка знаходкі — `#bd852c` — тамсама | M81 — тон абводкі знаходкі заменены (#bd852c→#0000ff) | К «the marks sit on the mockup's spots and keep the…» |
| Свячэнне знаходкі — `#eec66b` — тамсама | M82 — тон свячэння знаходкі заменены (#eec66b→#0000ff) | К «the marks sit on the mockup's spots and keep the…» |
| Маўленне дракона — толькі Caveat — канон шрыфтоў (`docs/agent-rules/design-qa.md`); загаловак кампанента | M17 — шрыфт маўлення прыбраны | М «the mount renders the overlay and stays…» |
| Словы дракона — праз `ScaledText` (G06.05: вялікі тэкст не далей за кананічны каэфіцыент) — канон G06.05; `components/scaled-text.tsx` | M84 — кап шрыфту знят са слоў маўлення (ScaledText → без капа) | М «the mount renders the overlay and stays…» |
| Гліфы знакаў — праз `ScaledText` (G06.05) — тамсама | M85 — кап шрыфту знят з гліфа знаходкі; M86 — кап шрыфту знят з гліфа «?!» | К «the marks sit on the mockup's spots and keep the…» |
| Дэма-пілы — шрыфт інтэрфейсу, не Caveat — design-QA (кандыдат «Caveat па-за маўленнем») | M48 — Caveat на дэма-пілах | Э «the demo build shows the trigger row and plays the…» |
| Маўленне — live region `polite` — design-QA (TalkBack) | M34 — бурбалка без live region | М «the mount renders the overlay and stays…» |
| Фігурка — дэкарацыя: `Svg` — не элемент доступу — design-QA (TalkBack) | M35 — Svg фігуркі даступны чытальніку | М «the mount renders the overlay and stays…» |
| Знакі «✦» і «?!» схаваныя ад экраннага чытальніка — пропы маркера і знака | M36 — знаходка бачная чытальніку | К «the secret stage renders follow the frame time…» |
| Словы — згенераваны каталог: кожная лакаль адказвае сваім наборам, невядомая — беларускім — каментар `dragonStrings` | M16 — локаць pl маўкліва падае ў be | К «every complete locale renders its own non-empty replica…» |

**Трыгеры і крама (DR2)**

| Правіла (дзе запісана) | Мутацыя ў часовай копіі | Тэст, які падае |
|---|---|---|
| Названы трыгер выклікае сваю рэакцыю — загаловак кантролера; DR2 | M41 — названы трыгер выклікае чужую рэакцыю | М «the named animation triggers set their kind and keep…»; Э «the demo build shows the trigger row and plays the…» |
| Дракон паказваецца толькі па трыгеры: экран меню сам яго не выклікае — DR2; загаловак кантролера | M39 — меню выклікае дракона пры мантаванні | Э «the menu screen hosts the overlay idle…» |
| Паўторны трыгер перазапускае сцэну (nonce) — каментар стану крамы | M15 — крама не павялічвае nonce | М «the trigger store restarts a playing reaction and…» |
| Новы трыгер пачынае адлік часу нанова (`startedAt`) — тамсама | M40 — крама не абнаўляе startedAt | М «the mount renders the overlay and stays…»; М «one frame re-renders the pose container alone…»; М «the auto-hide waits for the exit to finish and unmounts…»; М «the mount answers reduced motion with the final pose…»; Э «the overlay clock moves the peek and auto-dismisses at…» |
| `dismiss` зачыняе накладку — кантракт крамы | M60 — dismiss нічога не робіць | М «the trigger store restarts a playing reaction and…»; М «the named animation triggers set their kind and keep…»; М «the mount renders the overlay and stays…»; М «one frame re-renders the pose container alone…»; М «the auto-hide waits for the exit to finish and unmounts…»; М «the mount answers reduced motion with the final pose…»; Э «the overlay clock moves the peek and auto-dismisses at…» |
| Лапы ёсць па змаўчанні — кантракт `show(kind, opts)` | M42 — лапы па змаўчанні выключаны | М «the trigger store restarts a playing reaction and…»; Э «the demo build shows the trigger row and plays the…» |
| Мацаванне перадае сцяг лапак накладцы — каментар мацавання | M43 — мацаванне ігнаруе сцяг лапак | Э «the demo build shows the trigger row and plays the…» |
| Кнопка «галава без лап» выклікае рэакцыю без лап — каментар дэма-стужкі | M58 — кнопка «галава без лап» з лапамі | Э «the demo build shows the trigger row and plays the…» |
| Дэма-пілы выклікаюць свае сцэны і падпісаны словамі каталога для сваёй сцэны — тамсама | M62 — дэма-кнопка выклікае чужую рэакцыю; M87 — піл «Выглянуў справа» выклікае радасць; M88 — піл «Узрадаваўся» выклікае цікавасць; M89 — падпісы пілоў «Выглянуў справа» і «Узрадаваўся» памяняныя месцамі | Э «the demo build shows the trigger row and plays the…» |

**Мацаванне накладкі і дэма-стужка**

| Правіла (дзе запісана) | Мутацыя ў часовай копіі | Тэст, які падае |
|---|---|---|
| Накладка не перахоплівае націсканні: `pointerEvents="none"` на корані выключае ўсё паддрэва — загаловак кампанента; каментар кораня | M11 — корань бярэ націсканні | М «the mount renders the overlay and stays…» |
| Абсалютнае запаўненне: накладка не бярэ слота ў раскладцы гаспадара — тамсама | M12 — корань без absoluteFill | М «the mount renders the overlay and stays…» |
| Idle: нічога не рэндэрыцца — каментар мацавання | M13 — idle рэндэрыць накладку | М «the mount renders the overlay and stays…»; М «one frame re-renders the pose container alone…»; М «the auto-hide waits for the exit to finish and unmounts…»; М «the mount answers reduced motion with the final pose…»; Э «the menu screen hosts the overlay idle…»; Э «the overlay clock moves the peek and auto-dismisses at…» |
| Гадзіннік кадраў належыць мацаванню: крок гадзінніка рухае фігурку — каментар мацавання (#553) | M10 — мёртвы гадзіннік | М «one frame re-renders the pose container alone…»; М «the auto-hide waits for the exit to finish and unmounts…»; Э «the overlay clock moves the peek and auto-dismisses at…» |
| Фігурка — `memo`: дрэва `Svg` не рэндэрыцца на кожным кадры — каментар `DragonFigure` | M91 — memo фігуркі знятае (дрэва Svg рэндэрыцца на кожным кадры) | М «one frame re-renders the pose container alone…» |
| Дэма-трыгеры — толькі ў зборцы `EXPO_PUBLIC_DEMO_MODE=1` — каментар `app/menu.tsx`; загаловак кантролера | M14 — дэма-стужка па-за дэма-зборкай | Э «the menu screen hosts the overlay idle…» |
| Стужка прапускае націсканні паміж піламі (`box-none`) — каментар дэма-стужкі | M22 — стужка блакуе націсканні паміж кнопкамі | Э «the demo build shows the trigger row and plays the…» |
| Дэма-стужка не паказваецца, пакінуўшы аркуш онбордзінгу — умова ў `app/menu.tsx` (не дакументавана як правіла) | M57 — дэма-стужка павярх онбордзінгу | Э «the demo build shows no trigger row while the…» |

**Гвард здароўя воркера**

| Правіла (дзе запісана) | Мутацыя ў часовай копіі | Тэст, які падае |
|---|---|---|
| Тэст з фейк-таймерамі размацоўвае дрэва да пераходу на сапраўдныя таймеры — каментар гарда ў `app/dragon-overlay-menu.test.tsx` (#568) | M21 — стары цела тэста гадзінніка пад гвардам | суіта падае ў `afterAll` — гвард здароўя воркера |

## Раўнд 4 рэв'ю (знаходка 2026-12-04, выпраўленні 2026-12-05)

Чацвёртае рэв'ю па сур'ёзнасці прапусціла PR, а гейт якасці тэстаў — не:
у табліцы заставаліся правілы без тэста, які падае на адкат (#576) — трэці
раўнд запар са знаходкай таго ж класа. Рэв'юер прагнаў свае мутацыі ў
часовай копіі: адкатваліся моўкча пераўтварэнне іканкавай прастары зыходнага
SVG (перагортванне вачэй і сківіцы), аўтасхаванне на пачатку выхаду, дэма-пілы
«Выглянуў справа» і «Узрадаваўся» з чужымі рэакцыямі, ключавы кадр адкату,
тоны знакаў, выбарка гадзінніка пры паменшаным руху, `memo` фігуркі і узлёт
рэплікі. Выпраўленні зноў толькі ў тэстах: код ад раўнда 3 не змяніўся.
Мутацыі рэв'юера ўключаны ў матрыцу даслоўна і ловяцца.

```bash
npx jest components/dragon-overlay.test.tsx -t "icon-space layers" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS components/dragon-overlay.test.tsx
Tests:       22 skipped, 1 passed, 23 total
```

Шэсць слаёў, намаляваных у іканкавай прастары, нясуць пераўтварэнне
зыходнага SVG даслоўна — у дадзеных, роўным маніфесту `dragon-paths.json`,
і ў матрыцах адрэндэраных `Path`; слаі, намаляваныя ў скрынцы 1024, — без
яго.

```bash
npx jest app/dragon-overlay.test.tsx -t "auto-hide waits" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS app/dragon-overlay.test.tsx
Tests:       5 skipped, 1 passed, 6 total
```

Аўтасхаванне чакае канца выхаду: за 120 мс да поўнай працягласці накладка
яшчэ змантаваная, згасае і падае; поўная працягласць яе размацоўвае без
чыёй-небудзь каманды dismiss.

```bash
npx jest app/dragon-overlay-menu.test.tsx -t "plays the reactions" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS app/dragon-overlay-menu.test.tsx
Tests:       3 skipped, 1 passed, 4 total
```

Кожны дэма-піл выклікае сваю сцэну: сцэна пазнаецца па намаляваным —
скрынка фігуркі, люстэрка, рот, знаходка, — а не па стану крамы; падпіс
піла — слова каталога для сваёй сцэны.

```bash
npx jest components/dragon-overlay.test.tsx -t "verbatim" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS components/dragon-overlay.test.tsx
Tests:       22 skipped, 1 passed, 23 total
```

Дадзеныя слаёў і ротаў — даслоўная копія кампанентаў прынятага набору:
тэст параўноўвае дыджост кожнай часткі з табліцай, злічанай з файлаў набору
(`option-a-components/*.svg`), таму змена любога контуру, тону або таўшчыні
абводкі падае на сваёй частцы. Дыджосты модуля супалі з наборам па ўсіх
частках.

Пры закрыцці знаходкі ў табліцу дададзеныя правілы, якіх там не было:
месцы і нахіл знакаў, праводка непразрыстасці і маштабу знакаў,
непразрыстасць кораня і падзенне выхаду да рэндэру, хвосцік бурбалкі, тон
чарніла, абводка і свячэнне знаходкі, офсеты ўводу і пазы адкату, капы
шрыфту на словах і гліфах.

## Раўнд фіксаў рэв'ю (2026-12-04)

Рэв'ю PR знайшло правал кадраў у ланцугу сакрэту (паміж вокнамі выбаркі
800–1150 мс дракон заміраў уваходзячым) і рот, намаляваны па-над усёй
галавой замест свайго слота маніфеста. Два кантракты цяпер пінуюцца
належнасцямі:

```bash
npx jest components/dragon-overlay.test.tsx -t "every moving moment" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS components/dragon-overlay.test.tsx
Tests:       22 skipped, 1 passed, 23 total
```

Уласцівасць перабірае ўсе чатыры рэакцыі з крокам 8 мс: дзе поза рухаецца,
наступны кадр не далей чым за 32 мс. Рэверт-праверка: былыя вокны сакрэту
падаюць на ёй (`800 → 1150` замест `832`).

```bash
npx jest app/dragon-overlay.test.tsx -t "one frame re-renders the pose container alone" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS app/dragon-overlay.test.tsx
Tests:       5 skipped, 1 passed, 6 total
```

Гадзіннік кадраў жыве ў мацаванні накладкі: за 160 мс руху поза фігуркі
мяняецца, а лік рэндэраў экрана-гаспадара не расце — і дрэва `Svg` фігуркі не
рэндэрыцца нанова (memo).

## Раўнд 3 рэв'ю (2026-12-04)

Трэцяе рэв'ю знайшло, што праводка паменшанага руху ў мацаванні не пакрыта:
пінулася толькі чыстая мадэль (`dragonFramePose(…, true)`), а ланцуг
`useReducedMotion()` → проп `reduceMotion` → гадзіннік ніводны тэст не
выклікаў — мутацыя `reduceMotion={false}` праходзіла ўсе суіты. Новы тэст
мацавання ідзе праз той самы шво, што і іншыя motion-суіты рэпо
(кіраваны stub `useReducedMotion` у `test/reanimated-stand-in.js`):

```bash
npx jest app/dragon-overlay.test.tsx -t "answers reduced motion" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS app/dragon-overlay.test.tsx
Tests:       5 skipped, 1 passed, 6 total
```

Пры ўключаным паменшаным руху рэакцыя адкрываецца на фінальнай позе
(паза адкату, пазначаная мадэллю для `reduceMotion`), рэпліка і знак «?!»
відавочныя адразу, крок гадзінніка нічога не рухае, аўтасхаванне спрацоўвае
на поўнай працягласці.

Гэта быў трэці раўнд рэв'ю на тым жа кодзе са знаходкай таго ж класа —
правіла без рэверт-тэсту. Замест чарговой латкі правілы накладкі
пералічаны адным праходам (раздзел «Правілы накладкі ↔ тэст, які падае на
адкат»): мутацыяй у часовай копіі для кожнага правіла пашуканы тэст, які
падае на адкат. Выявіліся правілы, якія трымаліся толькі прыладнымі
кадрамі, — люстэрка «цікаўнасці», рот кожнай сцэны, бурбалка радасці над
галавой, тон бурбалкі, падзенне на выхадзе; а таксама біт дракона на
мяжы, доступнасць фігуркі і знакаў, дэма-пілы без Caveat і дэма-стужка пад
аркушам онбордзінгу. Усе закрытыя сцвярджаннямі ў тэстах; код ад гэтага не
змяніўся.

## Раўнд 2 рэв'ю (2026-12-04)

Другое рэв'ю знайшло памылку знаку ў мацаванні фігуркі: `right: -45px` і
`right: -49px` мака — выступ скрынкі за правы край, а не адступ ад яго.
Дракон «сакрэту» быў відаць на правым краі да свайго ўводу і ў пазе
спакою перакрываў знаходку. Скрынкі цяпер лічыць чыстая `dragonFigureBox`:
левы край −37, 145, па цэнтры і 128 пры шырыні экрана 344 — як у маце.

```bash
npx jest components/dragon-overlay.test.tsx -t "figure boxes" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS components/dragon-overlay.test.tsx
Tests:       22 skipped, 1 passed, 23 total
```

Тэст сцвярджае скрынкі ўсіх чатырох рэакцый і тое, што ўводы справа
стартуюць цалкам за экранам (левы край плюс зрух не меншы за шырыню
экрана), на шырынях 344 і 1080.

Контур падбародка замацаваны літаралам прынятага набору — выраз у ім больш
не праходзіць:

```bash
npx jest components/dragon-overlay.test.tsx -t "chin stays solid" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS components/dragon-overlay.test.tsx
Tests:       22 skipped, 1 passed, 23 total
```

Тэст гадзінніка на меню параўноўвае позу да крока і пасля, а не з лічбай,
якая і так не роўная стартавай позе:

```bash
npx jest app/dragon-overlay-menu.test.tsx -t "overlay clock moves the peek" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS app/dragon-overlay-menu.test.tsx
Tests:       3 skipped, 1 passed, 4 total
```

Рэверт-праверкі гэтых выпраўленняў — у табліцы «Правілы накладкі ↔ тэст,
які падае на адкат» (раздзел вышэй): выраз у контуры падбародка, старыя
мацаванні скрынак, мёртвы гадзіннік — кожны са сваім тэстам.

## Кадры з рэальнай прылады

Прылада: realme RMX3840, Android 16 (wireless ADB), цёмная тэма. JS —
Metro з HEAD `929214f0` (код раўнду 3 рэв'ю; каміты пасля яго мяняюць
толькі дакументы і кадры), `EXPO_PUBLIC_DEMO_MODE=1` (дэма-трыгеры бачныя
толькі ў дэма-зборках). Кэш бандла на прыладзе правераны: у
`files/DevLauncherApp-BridgelessReactNativeDevBundle.js` пяць уваходжанняў
`VectorPaths` — рэндэрара частак фігуркі, якога ў папярэднім коде не было.
APK — dev-client arm64-v8a `by.kudy.app` (усталяваны 2026-12-03, sha256
`4671927c846fdaaa61a666e5b45c762804d69c8a119bd78560516a370b610a98`);
натыўныя ўваходы білду (package.json, lockfile, app.config.js, плагіны,
рэсурсы іконак/сплэшу) не мяняліся, таму натыўная частка супадае з білдам
гэтага HEAD.

```bash {image}
![З'яўленне знізу: усмешка, дзве лапы, рэпліка Caveat](../design-qa/evidence/dragon-overlay-2026-11-30/1-invite-settled.png)
```

```bash {image}
![Цікаўнасць справа: люстэркавая галава з выразаным бокам, адкрыты рот, бурбалка злева](../design-qa/evidence/dragon-overlay-2026-11-30/2-curious-settled.png)
```

```bash {image}
![Радасць: буйны план знізу](../design-qa/evidence/dragon-overlay-2026-11-30/3-cheer-settled.png)
```

```bash {image}
![Сакрэт: знак «?!» ўсплывае, рот-шок, галава ў адкате пры правым краі, знаходка свабодная](../design-qa/evidence/dragon-overlay-2026-11-30/4-secret-shock.png)
```

```bash {image}
![Сакрэт: рэпліка пасля здзіўлення](../design-qa/evidence/dragon-overlay-2026-11-30/4-secret-replica.png)
```

```bash {image}
![Галава без лап: падбародак суцэльны](../design-qa/evidence/dragon-overlay-2026-11-30/5-head-only-chin.png)
```

Шэсць станаў супадаюць з раундам 2 па кампазіцыі: пры піксельным
параўнанні фігурка і бурбалка не зрушыліся (лепшы зрух — нулявы),
адрозненні — толькі па контурах, ад фазы дыхання дракона і амбіентнага
руху карты меню.

### Рух сакрэту: схаваны старт, бесперапынны ўвод

```bash {image}
![Сакрэт на прыладзе: 14 кадраў праз ~250 мс, ад старта да дыхання](../design-qa/evidence/dragon-overlay-2026-11-30/6-secret-motion-burst.png)
```

Чатырнаццаць сырых кадраў зняты на самай прыладзе адразу пасля націску
«сакрэт» (`adb shell` з цыклам `screencap` у сыры файл, 218–269 мс на
кадр; таймстэмпы — `date +%s%3N` перад кожным кадрам, ад вяртання
`input tap`, выклад самага націску 110 мс). «Зменена» — лік пікселяў,
адрозных паміж суседнімі кадрамі (параўнанне PIL, парог 12 з 255).

| кадр | старт, мс | зменена пікселяў да папярэдняга | што рухаецца |
|---|---|---|---|
| 0 | 31 | — | без маркера і без дракона, правы край пусты |
| 1 | 255 | 49 264 | водгук націску кнопкі; правы край нерухомы |
| 2 | 502 | 30 955 | маркер ✦; правы край нерухомы |
| 3 | 740 | 132 860 | увод дракона з правага краю |
| 4 | 959 | 336 275 | дракон уваходзіць — пік змен |
| 5 | 1210 | 171 023 | адкат да пазы шоку, знак «?!» пачынае з'яўляцца |
| 6 | 1459 | 247 514 | знак «?!» ясны, рэпліка пачынае ўсплываць |
| 7 | 1716 | 174 596 | рэпліка ўсплывае |
| 8 | 1934 | 143 497 | рэпліка аселая, дыханне |
| 9 | 2178 | 9 728 | дыханне |
| 10 | 2432 | 7 779 | дыханне |
| 11 | 2667 | 15 617 | дыханне |
| 12 | 2936 | 21 506 | дыханне |
| 13 | 3188 | 19 026 | дыханне |

У кадрах 0–2 (31–502 мс) змяніліся толькі вобласці з x не больш за 424 —
водгук кнопкі і маркер; правы край экрана нерухомы, дракона на ім няма.
Дракон уводзіцца з кадра 3 (740 мс) — па біце мака 620 мс. Ніводнай пары
аднолькавых кадраў: рух бесперапынны ад уводу да дыхання.

## Межы дэмы

Гэта праверка інтэграцыі, не Android E2E. Клас рызыкі дыфа па
`docs/agent-rules/android-e2e-local.md` — стандартны: натыўныя залежнасці,
запуск, навігацыя і сховішча дыф не чапае, праверка ішла на фізічнай
прыладзе; эмулятарны smoke (высокі клас рызыкі), поўны
`e2e:android:local` і `visual:check` у гэтых сесіях не запускаліся —
NOT-VERIFIED. Заўвагі ўладальніка (бурбалка блізка да фігуркі, названыя
анімацыі) унесены ў гэтым жа PR; рашэнні запісаны ў
`docs/design/brand/decisions.md#dragon-option-a`.
