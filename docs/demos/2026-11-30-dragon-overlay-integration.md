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
экран меню не перарэндэрыцца на кожны кадр. Скрынкі фігуркі — значэнні мака
ў адзінках яго рамкі: «цікаўнасць» і «сакрэт» пры правым краю экрана, з
выразаным бокам, і да свайго ўводу цалком схаваныя. Адхіленні рэалізацыі ад
мака руху (адзінаццаць) пералічаны ў загалоўку модуля; усе прынятыя ўладарам як
рашэнне 2026-12-18 (DR4).

## Контрактная праверка (jest)

```bash
npx jest components/dragon-overlay.test.tsx app/dragon-overlay.test.tsx app/dragon-overlay-menu.test.tsx 2>&1 | grep -E "Tests:|Suites:"
```

```output
Test Suites: 3 passed, 3 total
Tests:       45 passed, 45 total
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
мацавання; рух без Reanimated-анімацыі — у дыфе няма анімацыйнага API
Reanimated.

Пазначэнні суітаў: **К** — `components/dragon-overlay.test.tsx`,
**М** — `app/dragon-overlay.test.tsx`, **Э** — `app/dragon-overlay-menu.test.tsx`.

**Анатомія фігуркі (DR1 — варыянт А: галава і дзве лапы)**

| Правіла (дзе запісана) | Мутацыя ў часовай копіі | Тэст, які падае |
|---|---|---|
| Адзін `Svg` з агульным viewBox маніфеста (0 0 1024 1024): слаі не могуць маштабавацца асобна — загаловак `components/dragon-overlay.tsx`; каментар `DragonFigure` | M23 — viewBox маніфеста заменены | К «the figure is one Svg with the manifest viewBox and the…» |
| Лапы — апошнія ў парадку маніфеста — загаловак кампанента; README набору | M26 — лапы не апошнія ў маніфесце | К «the figure is one Svg with the manifest viewBox and the…» |
| Парадак слаёў маніфеста: рогі, падбародак, твар, вочы, сківіца, абводка вачэй — маніфест набору; загаловак кампанента | M02 — рогі перастаўлены | К «the figure is one Svg with the manifest viewBox and the…»; К «the rendered nodes follow the manifest order…»; К «the icon-space layers carry the source SVG's conversion…» |
| Рот мацуецца ў свой слот — пасля сківіцы, пад абводкай вачэй — каментар `DRAGON_MOUTH_AFTER` | M01 — рот пасля абводкі вачэй | К «the rendered nodes follow the manifest order…»; К «the icon-space layers carry the source SVG's conversion…»; К «the renderer hands every stroked part its stroke…» |
| Тры роты: усмешка, адкрыты, шок — загаловак кампанента | M20 — рот-шок заменены шляхам | К «every layer and mouth is the accepted set's data,…»; К «the mouth switches between the three prepared…»; К «every scene carries its mockup mouth…»; Э «the demo build shows the trigger row and plays the…» |
| Кожная сцэна са сваім ротам: з'яўленне — усмешка, цікаўнасць і радасць — адкрыты, сакрэт — шок — загаловак кампанента (чатыры сцэны мака) | M30 — сакрэт з адкрытым ротам | К «every scene carries its mockup mouth…»; Э «the demo build shows the trigger row and plays the…» |
| «Цікаўнасць» — люстэркавая галава — загаловак кампанента | M29 — цікаўнасць без люстэрка | К «every scene carries its mockup mouth…»; Э «the demo build shows the trigger row and plays the…» |
| Люстэрка перагортае ўсю фігурку разам — вакол сярэдзіны скрынкі (x' = 1024 − x); без люстэрка пераўтварэнні згортваюцца ў тоеснасць — каментар групы `dragon-mirror`; каментар тэста «mirror flips» | M19 — люстэрка выключана; M149 — люстэрка вакол іншай восі: пераклады да цэнтра прыбраныя, група — scale(±1 1) | К «the mirror flips the whole figure as one group»; К «every scene carries its mockup mouth…»; Э «the demo build shows the trigger row and plays the…» |
| Адзін знешні кантэйнер рухае ўсю фігурку — галава, рот і лапы не раз'язджаюцца — загаловак кампанента; каментар кантэйнера `dragon-figure` | M24 — фігурка без трансфарма кантэйнера | М «one frame re-renders the pose container alone…»; М «a repeat of the playing scene's trigger restarts it…»; М «the auto-hide waits for the exit to finish and unmounts…»; М «the mount answers reduced motion with the final pose…»; Э «the overlay clock moves the peek and auto-dismisses at…» |
| Цень фігуркі — няма (мака: `.dragon` нясе `drop-shadow(0 7px 6px #321b1338)` — адхіленне, DR4: прынята ўладаром 2026-12-18) — загаловак модуля («Where the code departs…»); каментар тэста «box metrics» | M161 — цень фігуркі дададзеная (у кодзе яе няма — адхіленне ад drop-shadow мака) | К «the bubble and the marks keep the mockup's box…» |
| Дзве лапы, без рук і крылаў (буйны план) — README набору (anatomy note) | M27 — трэцяя лапа | К «the figure is one Svg with the manifest viewBox and the…»; К «the rendered nodes follow the manifest order…»; К «the mouth switches between the three prepared…»; К «the icon-space layers carry the source SVG's conversion…»; К «the renderer hands every stroked part its stroke…»; Э «the demo build shows the trigger row and plays the…» |
| Лапы пропускаюцца разам — загаловак кампанента | M25 — правая лапа рэндэрыцца і пры схаваных лапах | К «the rendered nodes follow the manifest order…»; К «the chin stays solid without paws and the legs both…»; К «the head-only overlay renders the figure without legs…»; Э «the demo build shows the trigger row and plays the…» |
| Падбародак суцэльны: адзін замкнёны контур без выраза — README набору; каментар слаёў лапак | M03 — выраз у падбародку | К «the chin stays solid without paws and the legs both…»; К «every layer and mouth is the accepted set's data,…»; К «the head-only overlay renders the figure without legs…» |
| Слаі з іканкавай прастары нясуць пераўтварэнне зыходнага SVG даслоўна (зрух + перагортванне + маштаб 0.2); слаі, намаляваныя ў скрынцы 1024, — без яго — загаловак `components/dragon-overlay-paths.ts`; маніфест `assets/kudy-splash/dragon-paths.json` | M63 — перагортванне ў пераўтварэнні іканкавай прастары прыбранае (scale 0.2 -0.2 → 0.2 0.2); M63b — зрух у пераўтварэнні іканкавай прастары прыбраны (translate 0 1024 → 0 0) | К «every layer and mouth is the accepted set's data,…»; К «the icon-space layers carry the source SVG's conversion…» |
| Дадзеныя слаёў і ротаў — даслоўная копія кампанентаў прынятага набору: кожны кантур, тон і таўшчыня абводкі; рэндэр перадае кожную абводку ўзлам — таўшчыню, круглые канцы і колер — загаловак `components/dragon-overlay-paths.ts`; файлы набору `option-a-components/*.svg`; каментар тэста «hands every stroked part» | M94 — кантур твару зменены (адна лічба ў d); M95 — тон сківіцы і падбародка заменены (#e4bd8f→#ff00ff); M96 — таўшчыня абводкі вачэй 45→40; M97 — колер зрачкаў заменены (#432315→#000000); M98 — кантур усмешкі зменены (адна лічба ў d); M150 — рэндэр не перадае колер абводкі (stroke прыбраны ў VectorPaths); M151 — рэндэр не перадае таўшчыню абводкі (strokeWidth прыбраны ў VectorPaths); M152 — рэндэр не перадае круглых канцоў абводкі (strokeLinecap прыбраны ў VectorPaths) | К «every layer and mouth is the accepted set's data,…»; К «the figure is one Svg with the manifest viewBox and the…»; К «the renderer hands every stroked part its stroke…» |

**Сцэны і рытм мака (DR2 — названыя анімацыі)**

| Правіла (дзе запісана) | Мутацыя ў часовай копіі | Тэст, які падае |
|---|---|---|
| Скрынкі фігуркі — значэнні мака ў адзінках яго рамкі 344×618: левы край −37, 145, па цэнтры, 128 — і маштабуюцца з шырынёй экрана (мака: экран 330×604 унутры рамкі 7 px, там гэтыя скрынкі на 131 і 114 — адхіленне, DR4: прынята ўладаром 2026-12-18); скрынка на экране — квадрат (мака: `.dragon` бярэ вышыню з прапорцый свайго малюнка, 1:1) з левым краем, шырынёй і адметкай знізу мадэлі — маца `body-options.html`; каментар `FIGURE_ANCHORS`, `dragonFigureBox`; тэст «the figure boxes sit…»; загаловак модуля; тэст «every scene's figure box keeps…» | M04 — старое мацаванне фігуркі; M04b — скрынка фігуркі не маштабуецца з шырынёй экрана (фіксацыя на 344); M175 — скрынка фігуркі без вышыні (не квадрат); M176 — скрынка фігуркі без левага краю (left: auto) | К «the figure boxes sit where the mockup puts them and the…»; К «the bubble hugs the figure…»; Э «the demo build shows the trigger row and plays the…»; К «every scene's figure box keeps the mockup's bottom mark…» |
| Адметкі знізу — маца для кожнай сцэны (−14, 96, −18, 85 ад 618) — каментар «Scene geometry» | M37 — сакрэт на адметцы знізу 0; M103 — «цікаўнасць» ніжэй, чым у маце (96→40 знізу); M103b — з'яўленне ніжэй, чым у маце (−14→−24 знізу); M103c — радасць ніжэй, чым у маце (−18→−8 знізу) | К «the bubble hugs the figure…»; К «every scene's figure box keeps the mockup's bottom mark…» |
| З'яўленне і радасць выглядваюць знізу — загаловак кампанента | M28 — уводы збоку замест знізу | М «a repeat of the playing scene's trigger restarts it…»; К «invite peeks from below on the mockup's beat and…» |
| Уводы сцэн — мака: від і офсет (знізу −55/220; «цікаўнасць» справа 210/22; сакрэт — адкат 240/−35) — каментар `PEEK_UP_FROM`, `RECOIL_FROM`, `FIGURE_ANCHORS`; мака `peek-up`, `peek-right`, `secret-recoil` | M54 — офсет уводу знізу зменены (220→200); M54b — офсет уводу сакрэту зменены (−35→−25); M109 — «цікаўнасць» уводзіцца не справа (peek-right → peek-up); M109b — сакрэт уводзіцца без адкату (recoil → peek-right) | К «invite peeks from below on the mockup's beat and…»; М «a repeat of the playing scene's trigger restarts it…»; К «the secret chain plays the mockup's beats…»; К «curious enters from the right on its own beat»; К «the figure boxes sit where the mockup puts them and the…»; К «every moving moment of every reaction gets its next…» |
| Уводы справа стартуюць цалкам за экранам — каментар `PEEK_RIGHT_FROM`; дэма | M38 — увод цікаўнасці скарочаны | К «curious enters from the right on its own beat»; К «the figure boxes sit where the mockup puts them and the…» |
| Біт знаходкі — 0,15 с — загаловак кампанента; каментар `dragonFramePose` | M05 — біт знаходкі 150→160 | К «the secret chain plays the mockup's beats…»; К «the reaction exits after its hold and the sample…»; К «every moving moment of every reaction gets its next…»; К «the marks' rendered opacity and scale follow the model…» |
| Біт дракона — 0,62 с — тамсама | M31 — біт дракона 620→640 | К «the secret chain plays the mockup's beats…» |
| Біт здзіўлення — 1,15 с — тамсама | M32 — біт здзіўлення 1150→1200 | К «the secret chain plays the mockup's beats…» |
| Біт рэплікі — 1,52 с — тамсама | M33 — біт рэплікі 1520→1560 | К «the secret chain plays the mockup's beats…» |
| Словы прыходзяць сваім бітам пасля ўводу — ва ўсіх сцэнах з уводам — тэст «invite peeks…»; загаловак кампанента | M53 — біт маўлення ўводаў 720→1000; M116 — словы «цікаўнасці» не чакаюць уводу (біт → 0); M116b — словы радасці не чакаюць уводу (біт → 0) | К «invite peeks from below on the mockup's beat and…»; К «curious enters from the right on its own beat»; К «cheer uses the bigger plan from below»; К «the reaction exits after its hold and the sample…»; М «the clock's frames land on the plan…» |
| Пасля ўводу фігурка дыхае — у ўсіх чатырох сцэнах, з пікам 1,015 (мака: `1 → 1.015 → 1` толькі ў трох сцэнах уводу — адхіленне, DR4: прынята ўладаром 2026-12-18) — загаловак кампанента; каментар вокнаў выбаркі; загаловак модуля («Where the code departs…») | M52 — дыханне прыбранае; M104 — дыханне ў ланцугу сакрэту прыбранае; M128 — амплітуда дыхання павялічана (0.015→0.05) | К «invite peeks from below on the mockup's beat and…»; К «cheer uses the bigger plan from below»; К «the secret chain plays the mockup's beats…» |
| Дыханне — сінус вакол 1: ападае ніжэй за 1 — пік 1,015 праз 750 мс, упадзіна 0,985 праз 2250 мс (мака не ападаецца ніжэй за 1 — адхіленне, DR4: прынята ўладаром 2026-12-18) — загаловак модуля («Where the code departs…»); каментар тэста «invite peeks…» | M141 — дыханне больш не ападаецца ніжэй за 1 (модуль сінуса, як у мацы) | К «invite peeks from below on the mockup's beat and…»; К «the secret chain plays the mockup's beats…» |
| Рух інтэрпаляецца smoothstep (агульны `ease` сплэшу і накладкі) — у кожнай кропцы выкліку: уводы, абодва сегменты адкату, стрыбкі знакаў, непразрыстасць і ўзлёт рэплікі, выхад (мака: `cubic-bezier(.2,1.3,.4,1)` з пералётам для ўводаў і адкату, `ease` для `say` і `pop-mark` — адхіленне, DR4: прынята ўладаром 2026-12-18) — загаловак `components/animation-ease.ts`; загаловак модуля | M108 — smoothstep заменены лінейнай інтэрпаляцыяй; M131 — непразрыстасць рэплікі ідзе лінейна (без smoothstep); M131b — першы сегмент адкату (увод сакрэту) ідзе лінейна; M131c — уводы з'яўлення, «цікаўнасці» і радасці ідуць лінейна; M133 — узлёт рэплікі ў мадэлі ідзе лінейна (без smoothstep); M134 — згасанне выхаду ідзе лінейна (без smoothstep); M134b — падзенне выхаду ідзе лінейна (без smoothstep); M153 — апошні сегмент адкату (65 → 100 %) ідзе лінейна (без smoothstep); M154 — абодва сегменты стрыбка знакаў ідуць лінейна (без smoothstep); M162 — крывая непразрыстасці знакаў лінейная (ease заменены простым дзяленнем) | К «invite peeks from below on the mockup's beat and…»; К «the secret chain plays the mockup's beats…»; К «the reaction exits after its hold and the sample…»; М «the auto-hide waits for the exit to finish and unmounts…»; К «cheer uses the bigger plan from below»; К «the bubble rises into its place and carries its tail…»; К «every scene renders its own replica, outside the SVG…» |
| Ключавыя кадры адкату сакрэту: 40 % — пасадка ў нуль, 65 % — паза спачынку (−12, 7, −9°, 1.1), 100 % — канцовая паза (−7, 4, −5°, 1.05); адкат — 900 мс; сярэдні сегмент нясе вярчанне, маштаб і абодва зрухі — каментар `RECOIL_REST`; мака `secret-recoil` | M64 — ключавы кадр адкату 40→25 %; M64b — паза спачынку адкату зменена (−12→−14); M64c — канцовая паза адкату зменена (−5°→−6°); M111 — адкат даўжэйшы (900→1000 мс); M127 — сярэдні сегмент адкату без вярчання (0 → −9° адменены); M127b — сярэдні сегмент адкату без маштабавання (1 → 1.1 адменены); M127c — сярэдні сегмент адкату без зруху долу (0 → 7 адменены) | К «the secret chain plays the mockup's beats…»; К «reduced motion keeps the final pose with everything…» |
| Стрыбок знакаў (pop-mark): непразрыстасць і маштаб 0 → 1.25 на 70 % → 1 — пік роўна на 70 %; знаходка — 650 мс, «?!» — 450 мс — каментар `popScale`; мака `pop-mark` | M65 — стрыбок знака: пік 70→50 %; M65b — непразрыстасць знака завяршаецца на 50 %, не на 70 %; M112 — стрыбок знаходкі даўжэйшы (650→700 мс); M112b — стрыбок «?!» даўжэйшы (450→500 мс); M132 — пік стрыбка знака зрушаны (першы сегмент да 75 %); M132b — спад стрыбка знака пачынаецца пазней (з 80 %) | К «the secret chain plays the mockup's beats…»; К «the marks' rendered opacity and scale follow the model…» |
| Дзе поза рухаецца — наступны кадр не далей чым за 32 мс; стацыянарнае ўтрымліванне пераскокваецца; кадры ідуць па плане: крок да канца вокны ўрэзаны, а не фіксованыя 32 мс пасля папярэдняга тыка — каментар вокнаў выбаркі; каментар тэста «the clock's frames land on the plan…» | M06 — старыя вокны выбаркі; M180 — крок гадзінніка — фіксованыя 32 мс пасля папярэдняга тыка (без плана) | К «the reaction exits after its hold and the sample…»; К «every moving moment of every reaction gets its next…»; М «the clock's frames land on the plan…» |
| Знак знаходкі рэндэрыцца толькі ў ланцугу сакрэту — каментар маркера | M56 — знаходка рэндэрыцца ва ўсіх рэакцыях | М «the mount renders the overlay and stays…»; Э «the demo build shows the trigger row and plays the…» |
| Знаходка — 19 % шырыні экрана, як у маца `.secret-marker`; вышыня — 58 % вышыні экрана (мака лічыць свае 58 % ад сцэны меню пад шапкай статусу: там дыск на 23 px вышэй — адхіленне, DR4: прынята ўладаром 2026-12-18) — маца `.secret-marker`; загаловак модуля; каментар тэста «the marks keep…» | M66 — знаходка вышэй, чым у маце (58→50 % вышыні); M66b — знаходка правей, чым у маце (19→29 % шырыні) | К «the marks keep their places and the accepted set's…» |
| Гліф «✦» — па цэнтры дыска (мака: `place-items: center`) — загаловак модуля; каментар тэста «the marks keep…» | M177 — гліф «✦» не цэнтраваны па вертыкалі (alignItems прыбраны); M178 — гліф «✦» не цэнтраваны па гарызанталі (justifyContent прыбраны) | К «the marks keep their places and the accepted set's…» |
| «?!» — 13u ад правага краю і 350u знізу — лічбы мака `.shock-mark` (13 px і 350 px ад краёў экрана мака 330×604), узятыя ў адзінках кода — рамкі 344×618; у маштабе экрана мака гэта 342 px знізу — адхіленне адзінак, DR4: прынята ўладаром 2026-12-18 | M67 — «?!» ніжэй, чым у маце (350→300 знізу) | К «the marks keep their places and the accepted set's…» |
| «?!» нахілены на 14° — маца `.shock-mark` | M68 — нахіл «?!» прыбраны (14→0°) | К «the marks' rendered opacity and scale follow the model…» |
| Непразрыстасць знаходкі — з мадэлі кадра — стылі маркера | M69 — непразрыстасць знаходкі замацавана на 1 | К «the marks' rendered opacity and scale follow the model…» |
| Маштаб знаходкі — з мадэлі кадра — тамсама | M70 — маштаб знаходкі замацаваны на 1 | К «the marks' rendered opacity and scale follow the model…» |
| Непразрыстасць «?!» — з мадэлі кадра — тамсама | M71 — непразрыстасць «?!» замацавана на 1 | К «the secret stage renders follow the frame time…»; К «the marks' rendered opacity and scale follow the model…» |
| Маштаб «?!» — з мадэлі кадра — тамсама | M72 — маштаб «?!» замацаваны на 1 | К «the marks' rendered opacity and scale follow the model…» |
| Трыманне: сцэна цалком на экране да пачатку выхаду — канстанта `EXIT_AT_MS`, `EXIT_MS`; каментар мацавання | M51 — трыманне скарочана 5200→4000; M113 — выхад карацейшы (240→120 мс) | К «the reaction exits after its hold and the sample…»; М «the auto-hide waits for the exit to finish and unmounts…» |
| Выхад: згасанне — design-QA рэпорт (выходная анімацыя) | M59 — выхад без згасання | М «the auto-hide waits for the exit to finish and unmounts…»; К «the reaction exits after its hold and the sample…» |
| Выхад: зрух долу — тамсама | M50 — выхад без падзення | К «the reaction exits after its hold and the sample…»; М «the auto-hide waits for the exit to finish and unmounts…» |
| Выхад: непразрыстасць кораня накладкі — з мадэлі кадра — каментар кораня накладкі | M93 — непразрыстасць кораня накладкі замацавана на 1 (згасанне не даходзіць) | М «the auto-hide waits for the exit to finish and unmounts…» |
| Выхад: падзенне даходзіць да кантэйнера фігуркі — каментар кантэйнера `dragon-figure` | M92 — падзенне на выхадзе не даходзіць да кантэйнера фігуркі | М «the auto-hide waits for the exit to finish and unmounts…» |
| Аўтасхаванне: на поўнай працягласці мацаванне выклікае dismiss — пасля выхаду, не на яго пачатку; працягласць лічыцца ад трыгера, а не ад старта эфекта гадзінніка — загаловак кантролера; каментар мацавання; каментар тэста «the auto-hide counts from the trigger…» | M07 — аўтасхаванне выключана; M90 — аўтасхаванне на пачатку выхаду (поўная працягласць → EXIT_AT_MS); M181 — аўтасхаванне лічыцца ад старта эфекта, а не ад трыгера | М «the auto-hide waits for the exit to finish and unmounts…»; М «a restart cancels the previous run's auto-hide…»; М «the auto-hide counts from the trigger, not from the…»; М «the mount answers reduced motion with the final pose…»; Э «the overlay clock moves the peek and auto-dismisses at…» |

**Паменшаны рух**

| Правіла (дзе запісана) | Мутацыя ў часовай копіі | Тэст, які падае |
|---|---|---|
| Мадэль адразу дае фінальную позу без праляту і без дыхання (сакрэт — канцовая паза адкату) — загаловак кампанента; каментар `dragonFramePose`; README набору | M08 — reduced-галіна мадэлі выключана; M117 — фінальная паза сакрэту пры паменшаным руху — спачынак, не канец; M117b — дыханне пад паменшаным рухам (фінальная паза не стаіць) | М «the mount answers reduced motion with the final pose…»; К «reduced motion keeps the final pose with everything…» |
| Налада сістэмы даходзіць да мацавання (`useReducedMotion` → проп → гадзіннік) — каментар мацавання (#575) | M09 — праводка reduceMotion у мацаванні | М «the mount answers reduced motion with the final pose…» |
| Гадзіннік мацавання не кадруе: ніводнага рэндэра кадра за ўсю рэакцыю — каментар галіны ў `useDragonOverlayClock` | M73 — галіна паменшанага руху ў гадзінніку выдаленая (гадзіннік кадруе) | М «the mount answers reduced motion with the final pose…» |

**Бурбалка, словы і доступнасць (DR3, канон шрыфтоў)**

| Правіла (дзе запісана) | Мутацыя ў часовай копіі | Тэст, які падае |
|---|---|---|
| Бурбалка прывязана да скрынкі фігуркі, а не да доляў экрана — `docs/design/brand/decisions.md` DR3; каментар `SPEECH_ANCHORS` | M44 — бурбалка па долях экрана | К «the bubble hugs the figure…» |
| Бурбалка сакрэту — злёгку над галавой — DR3; каментар `SPEECH_ANCHORS` | M45 — бурбалка сакрэту адарвана ад галавы | К «the bubble hugs the figure…» |
| Бурбалка радасці — злёгку над галавой — DR3; каментар `SPEECH_ANCHORS` | M47 — бурбалка радасці прылягае да галавы | К «the bubble hugs the figure…» |
| Бурбалка справа ад фігуркі мацуецца левым краем — каментар `SPEECH_ANCHORS` | M46 — левы анкер бурбалкі з'яўлення зрушаны | К «the bubble hugs the figure…» |
| Бурбалкі «цікаўнасці» і з'яўлення — злёгку над галавой — DR3; каментар `SPEECH_ANCHORS`; мака (365, 246) | M102 — бурбалка «цікаўнасці» адарвана ад галавы (25→−40); M114 — бурбалка з'яўлення адарвана ад галавы (16→60) | К «the bubble hugs the figure…» |
| Бурбалка злева ад фігуркі мацуецца правым краем — тамсама | M18b — правы край бурбалкі цікаўнасці зрушаны | К «the bubble hugs the figure…» |
| Шырына бурбалкі — маца: левы край у 17u і 18u ад краю экрана — каментар каля `speechRight` | M18 — шырына бурбалкі сакрэту 210→240; M115 — шырыня бурбалкі «цікаўнасці» 180→220 | К «the bubble hugs the figure…» |
| Шырына бурбалак — маца `.speech`: 180 для з'яўлення, «цікаўнасці» і радасці, 210 для сакрэту — каментар `SPEECH_ANCHORS`; мака `.speech`; каментар тэста «the bubble hugs…» | M158 — шырына бурбалкі з'яўлення 180→240; M158b — шырына бурбалкі радасці 180→240 | К «the bubble hugs the figure…» |
| Каробкі бурбалкі і знакаў — памеры мака (`.speech`, `.secret-marker`, `.shock-mark`): радыусы, адступы, словы і гліфы, абводка знаходкі; міжрадковы інтэрвал слоў — 26u (мака: `1.15`, 26,45 px — адхіленне, DR4: прынята ўладаром 2026-12-18); палоса свячэння — 10u (мака: вонкавае кольца `box-shadow` — адхіленне, DR4: прынята ўладаром 2026-12-18) — маца `body-options.html`; каментар тэста «box metrics»; загаловак модуля | M120 — радыус бурбалкі 15→20; M120b — падзапар бурбалкі 9→12; M120c — памер слоў 23→26; M120d — абводка знаходкі 2→4; M120e — гліф знаходкі 29→31; M120f — кольца свячэння 10→6; M120g — радыус «?!» 12→16; M120h — гліф «?!» 34→30; M120i — падзапар «?!» 7→9; M160 — міжрадковы інтэрвал рэплікі 26u→30u; M166 — адзінка маштабу фігуркі u = 1 (не шырыня экрана / 344); M167 — адзінка маштабу бурбалкі u = 1 (не шырыня экрана / 344) | К «the bubble and the marks keep the mockup's box…»; К «the bubble rises into its place and carries its tail…» |
| Свячэнне знаходкі — палоса ўсярэдзіне дыска, ад края да края (48u) — загаловак модуля («Where the code departs…»); каментар тэста «box metrics» | M142 — кольца свячэння больш не ахоплівае дыск (48u → 20u) | К «the bubble and the marks keep the mockup's box…» |
| Цень бурбалкі і знака «?!» — чарніла мака (`dragonTones.artShadow`) і ягоная доля (0,17 і 0,25); размыццё і зрух — удвая меншыя за мака (бурбалка 7/2 супраць 14/4, знак 4/1 супраць 9/2 — адхіленне, DR4: прынята ўладаром 2026-12-18); на Android — платформе кадраў evidence — цень бурбалкі і знака «?!» — кантур ад elevation 3 і 2 у тоне artShadow: Android не чытае размыццё і зрух — загаловак модуля; каментар тэста «the marks keep their places…»; каментар Android у загалоўку модуля | M137 — размыццё цені бурбалкі вярнулася да мака (7 → 14); M138 — зрух цені бурбалкі вярнуўся да мака (2 → 4); M139 — размыццё цені знака «?!» вярнулася да мака (4 → 9); M140 — зрух цені знака «?!» вярнуўся да мака (1 → 2); M146 — празрыстасць цені бурбалкі падвоена (0.17 → 0.34); M147 — празрыстасць цені знака «?!» падвоена (0.25 → 0.5); M163 — elevation бурбалкі прыбраны (на Android цень не ад чаго ўзяць); M164 — elevation знака «?!» прыбраны (на Android цень не ад чаго ўзяць) | К «the marks keep their places and the accepted set's…» |
| Вага гліфа «✦» — 600 (у мака звычайная — адхіленне, DR4: прынята ўладаром 2026-12-18) — загаловак модуля; каментар тэста «box metrics» | M136 — вага гліфа знаходкі «✦» прыбраная (600 → звычайная, як у мацы) | К «the bubble and the marks keep the mockup's box…» |
| Тон бурбалкі — фікаваны святлы тон прынятага арту, незалежны ад тэмы — каментар тонаў; design-QA (кантролі канона) | M49 — тон бурбалкі заменены | К «the marks keep their places and the accepted set's…»; К «the bubble rises into its place and carries its tail…»; К «the bubble hugs the figure…» |
| Рэпліка ўсплывае: зрух бурбалкі — узлёт з мадэлі (9u → 0 за 350 мс) — каментар `SpeechBubble`; мака `say` | M74 — узлёт рэплікі на ўзроўні рэндэру прыбраны (translateY 0); M110 — узлёт рэплікі даўжэйшы (350→500 мс) | К «the bubble rises into its place and carries its tail…»; К «invite peeks from below on the mockup's beat and…»; К «curious enters from the right on its own beat»; К «cheer uses the bigger plan from below»; К «the secret chain plays the mockup's beats…» |
| Кожная сцэна — са сваёй рэплікай; словы жывуць па-за SVG, і люстэрка іх не закранае — кантракт дамена `native.dragon`; загаловак кампанента | M106 — «цікаўнасць» гаворыць рэплікай радасці; M118 — словы ўнутры SVG фігуркі; M119 — словы бурбалкі люстэркаваныя (scaleX −1) | К «every scene renders its own replica, outside the SVG…»; К «the bubble rises into its place and carries its tail…» |
| Хвосцік бурбалкі — трыкутнік у сваім квадраце 10×9 (`viewBox`) у тоне бурбалкі пад левым краем: 25u ад яго — мака `.speech::after`; памер 10×9u, вяршыня ў 2u ад левага краю, адступ 8u — рэалізацыя (мака: 20×10 px, вяршыня пасярэдзіне, на 9 px — адхіленне, DR4: прынята ўладаром 2026-12-18) — каментар `SpeechBubble`; мака `.speech::after`; загаловак модуля | M75 — хвосцік бурбалкі прыбраны; M76 — хвосцік бурбалкі ў чужым тоне; M77 — хвосцік бурбалкі зрушаны да правага краю (25→250u); M78 — форма хвосціка заменена; M168 — хвосцік бурбалкі паводле маца — 20×10u (у кодзе 10×9u); M174 — хвосцік без viewBox (шлях больш не маштабуецца з u) | К «every overlay box is placed absolutely inside the…»; К «the bubble rises into its place and carries its tail…»; М «one frame re-renders the pose container alone…» |
| Чарніла маўлення — `#743d25` — маца `.speech` | M80 — тон чарніла маўлення заменены (#743d25→#0000ff) | М «the mount renders the overlay and stays…» |
| Чарніла знакаў — `#8c5b16` — каментар тонаў; маца `.secret-marker` | M79 — тон чарніла знакаў заменены (#8c5b16→#0000ff) | К «the marks keep their places and the accepted set's…» |
| Фон знаходкі — `#fff3c8` — каментар тонаў; design-QA (кантроль 2: шэсць тонаў) | M83 — тон фону знаходкі заменены (#fff3c8→#ff00ff) | К «the marks keep their places and the accepted set's…» |
| Абводка знаходкі — `#bd852c` — тамсама | M81 — тон абводкі знаходкі заменены (#bd852c→#0000ff) | К «the marks keep their places and the accepted set's…» |
| Свячэнне знаходкі — `#eec66b` — тамсама | M82 — тон свячэння знаходкі заменены (#eec66b→#0000ff) | К «the marks keep their places and the accepted set's…» |
| Тоны дракона — токены: літаралы колераў жывуць толькі ў `dragonTones` (`components/design-tokens.ts`), значэнні — даслоўна тоны прынятага набору і мака: рогі, белі вачэй, лапы, галава, абводка вачэй і роты, цень бурбалкі і знака — `docs/agent-rules/code-review.md` §4 (Colours come from design tokens — гейт lint); загаловак блока `dragonTones` | M121 — тон рогаў заменены (#c98945→#ff00ff); M122 — тон белі вачэй заменены (#fcfaf3→#ff00ff); M123 — тон лап заменены (#a85f35→#ff00ff); M124 — тон галавы заменены (#743d25→#ff00ff); M125 — тон абводкі вачэй і ротаў заменены (#2e150b→#ff00ff); M126 — тон цені бурбалкі і знака заменены (#332417→#000000) | К «every layer and mouth is the accepted set's data,…»; К «the figure is one Svg with the manifest viewBox and the…»; К «the renderer hands every stroked part its stroke…»; К «the marks keep their places and the accepted set's…» |
| Маўленне дракона — толькі Caveat; гліфы знакаў — не Caveat і без сямейства: іх малюе сістэмны шрыфт платформы на сваім міжрадковым (для «?!» — адхіленне: мака задае Golos 700 на радку 1; «✦» у мацы — таксама сістэмны гліф, яго Golos не мае такога знака; DR4: прынята ўладаром 2026-12-18) — канон шрыфтоў (`docs/agent-rules/design-qa.md`); загаловак кампанента; загаловак модуля; каментар тэста «the marks keep…» | M17 — шрыфт маўлення прыбраны; M156 — Caveat на гліфе знаходкі «✦»; M156b — Caveat на гліфе «?!»; M185 — знаку «?!» зададзена сямейства інтэрфейсу (Golos); M186 — знаку «?!» зададзены міжрадковы інтэрвал у памер гліфа (мака: радок 1); M187 — гліфу «✦» зададзена сямейства інтэрфейсу | М «the mount renders the overlay and stays…»; К «the marks keep their places and the accepted set's…» |
| Словы дракона — праз `ScaledText` (G06.05: вялікі тэкст не далей за кананічны каэфіцыент) — канон G06.05; `components/scaled-text.tsx` | M84 — кап шрыфту знят са слоў маўлення (ScaledText → без капа) | М «the mount renders the overlay and stays…» |
| Гліфы знакаў — праз `ScaledText` (G06.05) — тамсама | M85 — кап шрыфту знят з гліфа знаходкі; M86 — кап шрыфту знят з гліфа «?!» | К «the marks keep their places and the accepted set's…» |
| Дэма-пілы — не голас дракона: подпіс без сямейства шрыфтоў (сістэмны шрыфт платформы; выгляд дэма-інструмента, не паверхня мака) — каментар дэма-стужкі ў `app/menu.tsx`; каментар тэста «the demo build shows the trigger row…» | M48 — Caveat на дэма-пілах; M184 — падпіс дэма-піла атрымаў сямейства інтэрфейсу | Э «the demo build shows the trigger row and plays the…» |
| Подпіс дэма-піла — праз `ScaledText` (G06.05: вялікі тэкст не далей за кананічны каэфіцыент) — `components/scaled-text.tsx`; каментар тэста «the demo build shows the trigger row…» | M165 — кап шрыфту зняты з подпісу дэма-піла (росце як сыры Text) | Э «the demo build shows the trigger row and plays the…» |
| Фон дэма-піла — токен `dragonTones.demoPillBg` (тон бурбалкі з празрыстасцю 0,92): літарала колару ў кодзе экрана няма — загаловак блока `dragonTones`; `docs/agent-rules/code-review.md` §4 | M135 — фон дэма-піла заменены (токен demoPillBg) | Э «the demo build shows the trigger row and plays the…» |
| Маўленне — live region `polite` — design-QA (TalkBack) | M34 — бурбалка без live region | М «the mount renders the overlay and stays…» |
| Фігурка — дэкарацыя: `Svg` — не элемент доступу — design-QA (TalkBack) | M35 — Svg фігуркі даступны чытальніку | М «the mount renders the overlay and stays…» |
| Знакі «✦» і «?!» схаваныя ад экраннага чытальніка — пропы маркера і знака | M36 — знаходка бачная чытальніку | К «the secret stage renders follow the frame time…» |
| Словы — згенераваны каталог: кожная лакаль адказвае сваім наборам, невядомая — беларускім; накладка і дэма-пілы гавораць на мове інтэрфейсу — каментар `dragonStrings`; радкі мацавання ў `app/menu.tsx` | M16 — лакаль pl маўкліва падае ў be; M100 — мацаванне накладкі гаворыць толькі па-беларуску (лакаль зашытая); M101 — дэма-пілы падпісаныя толькі па-беларуску (лакаль зашытая) | К «every complete locale renders its own non-empty replica…»; Э «the overlay and the demo pills speak the UI locale» |

**Трыгеры і крама (DR2)**

| Правіла (дзе запісана) | Мутацыя ў часовай копіі | Тэст, які падае |
|---|---|---|
| Названы трыгер выклікае сваю рэакцыю — загаловак кантролера; DR2 | M41 — названы трыгер выклікае чужую рэакцыю | М «the named animation triggers set their kind and keep…»; Э «the demo build shows the trigger row and plays the…»; Э «the overlay and the demo pills speak the UI locale» |
| Дракон паказваецца толькі па трыгеры: экран меню сам яго не выклікае — DR2; загаловак кантролера | M39 — меню выклікае дракона пры мантаванні | Э «the menu screen hosts the overlay idle…» |
| Паўторны трыгер той жа сцэны каміціць новы аб'ект стану — тоеснасць, на якой перазапускаецца гадзіннік мацавання: у мацаванні поза вяртаецца да стартавай — каментар `startedAt` у кантролеры; каментар тэста «the trigger store restarts…» | M130 — крама ігнаруе паўторны трыгер той жа сцэны | М «the trigger store restarts a playing reaction and…»; М «a repeat of the playing scene's trigger restarts it…»; М «a restart cancels the previous run's auto-hide…» |
| Новы трыгер пачынае адлік часу нанова (`startedAt`) — тамсама | M40 — крама не абнаўляе startedAt | М «one frame re-renders the pose container alone…»; М «a repeat of the playing scene's trigger restarts it…»; М «the auto-hide waits for the exit to finish and unmounts…»; М «a restart cancels the previous run's auto-hide…»; М «the auto-hide counts from the trigger, not from the…»; М «the clock's frames land on the plan…»; М «a dismiss mid-run cancels the sampler…»; М «the mount answers reduced motion with the final pose…»; Э «the overlay clock moves the peek and auto-dismisses at…» |
| Гадзіннік мацавання перазапускаецца на новым аб'екце стану: таймер аўтасхавання папярэдняга прагону скасоўваецца, сцэна жыве сваю поўную працягласць; cleanup эфекта адмяняе абодва таймеры папярэдняга прагону — аўтасхаванне і таймер кадраў — каментар `useDragonOverlayClock`; каментар тэста «a restart cancels…»; каментар тэста «a dismiss mid-run cancels the sampler…» | M159 — гадзіннік мацавання не перазапускаецца на новым аб'екце стану (state прыбраны з залежнасцяў эфекта); M148 — таймер аўтасхавання папярэдняга прагону не скасоўваецца ў cleanup гадзінніка; M179 — cleanup гадзінніка больш не адмяняе таймер кадраў | М «a restart cancels the previous run's auto-hide…»; М «a dismiss mid-run cancels the sampler…» |
| `dismiss` зачыняе накладку; на idle-краме ён нічога не каміціць — вяртаецца той самы аб'ект стану — кантракт крамы; каментар у краме | M60 — dismiss нічога не робіць; M182 — dismiss у idle каміціць новы аб'ект | М «the trigger store restarts a playing reaction and…»; М «the named animation triggers set their kind and keep…»; М «the mount renders the overlay and stays…»; М «one frame re-renders the pose container alone…»; М «a repeat of the playing scene's trigger restarts it…»; М «the auto-hide waits for the exit to finish and unmounts…»; М «a restart cancels the previous run's auto-hide…»; М «the auto-hide counts from the trigger, not from the…»; М «a dismiss mid-run cancels the sampler…»; М «the mount answers reduced motion with the final pose…»; Э «the overlay clock moves the peek and auto-dismisses at…» |
| Лапы ёсць па змаўчанні — сцяг лапак на вызванне: пасля «галавы без лап» наступны трыгер малюе з лапамі — кантракт `show(kind, opts)` | M42 — лапы па змаўчанні выключаны; M155 — лапы пасля «галавы без лап»: наступны трыгер без опцыі малюе без лап (paws бярзецца з папярэдняга прагону) | М «the trigger store restarts a playing reaction and…»; Э «the demo build shows the trigger row and plays the…» |
| Мацаванне перадае сцяг лапак накладцы — каментар мацавання | M43 — мацаванне ігнаруе сцяг лапак | Э «the demo build shows the trigger row and plays the…» |
| Кнопка «галава без лап» гуляе сцэну з'яўлення без лап — каментар дэма-стужкі | M58 — кнопка «галава без лап» з лапамі; M183 — кнопка «галава без лап» гуляе «радасць» без лап | Э «the demo build shows the trigger row and plays the…» |
| Дэма-пілы выклікаюць свае сцэны з лапамі і падпісаны словамі каталога для сваёй сцэны — тамсама | M62 — дэма-кнопка выклікае чужую рэакцыю; M87 — піл «Выглянуў справа» выклікае радасць; M88 — піл «Узрадаваўся» выклікае цікаўнасць; M89 — падпісы пілоў «Выглянуў справа» і «Узрадаваўся» памяняныя месцамі; M107 — піл «Узрадаваўся» — сцэна без лап | Э «the demo build shows the trigger row and plays the…»; Э «the overlay and the demo pills speak the UI locale» |

**Мацаванне накладкі і дэма-стужка**

| Правіла (дзе запісана) | Мутацыя ў часовай копіі | Тэст, які падае |
|---|---|---|
| Накладка не перахоплівае націсканні: `pointerEvents="none"` на корані выключае ўсё паддрэва — загаловак кампанента; каментар кораня | M11 — корань бярэ націсканні | М «the mount renders the overlay and stays…» |
| Абсалютнае запаўненне: накладка не бярэ слота ў раскладцы гаспадара; корань запаўняе яе па чатырох краях — тамсама | M12 — корань без absoluteFill; M105 — корань накладкі без нулявых уставак (absoluteFill → толькі position) | М «the mount renders the overlay and stays…»; К «every scene's figure box keeps the mockup's bottom mark…» |
| Кожная скрынка пласта — absolute у корані: яе месца — адступы ад краёў кораня (мака: `.dragon`, `.speech`, `::after`, `.secret-marker`, `.shock-mark` — `position: absolute`) — загаловак модуля; каментар тэста «every overlay box is placed absolutely…» | M169 — бурбалка страчила absolute (страчвае месца, офсеты застаюцца ў стылі); M170 — кантэйнер фігуркі страчыў absolute; M171 — знаходка страчыла absolute; M172 — кольца свячэння страчыла absolute; M173 — знак «?!» страчыў absolute | К «every overlay box is placed absolutely inside the…» |
| Idle: нічога не рэндэрыцца — каментар мацавання | M13 — idle рэндэрыць накладку | М «the mount renders the overlay and stays…»; М «one frame re-renders the pose container alone…»; М «a repeat of the playing scene's trigger restarts it…»; М «the auto-hide waits for the exit to finish and unmounts…»; М «a restart cancels the previous run's auto-hide…»; М «the auto-hide counts from the trigger, not from the…»; М «a dismiss mid-run cancels the sampler…»; М «the mount answers reduced motion with the final pose…»; Э «the menu screen hosts the overlay idle…»; Э «the overlay clock moves the peek and auto-dismisses at…» |
| Гадзіннік кадраў належыць мацаванню: крок гадзінніка рухае фігурку — па плану выбаркі (32 мс): за ўвод 720 мс не менш за 18 розных позаў — каментар мацавання (#553); каментар `useDragonOverlayClock` | M10 — мёртвы гадзіннік; M129 — крок гадзінніка ў мацаванні заменены фіксаванай паўзай (32 мс → 150 мс); M129b — крок гадзінніка ў мацаванні заменены фіксаванай паўзай (32 мс → 100 мс) | М «one frame re-renders the pose container alone…»; М «a repeat of the playing scene's trigger restarts it…»; М «the auto-hide waits for the exit to finish and unmounts…»; Э «the overlay clock moves the peek and auto-dismisses at…»; М «the clock's frames land on the plan…»; М «a dismiss mid-run cancels the sampler…» |
| Фігурка — `memo`: дрэва `Svg` не рэндэрыцца на кожным кадры — каментар `DragonFigure` | M91 — memo фігуркі знятае (дрэва Svg рэндэрыцца на кожным кадры) | М «one frame re-renders the pose container alone…» |
| Дэма-трыгеры — толькі ў зборцы `EXPO_PUBLIC_DEMO_MODE=1` — каментар `app/menu.tsx`; загаловак кантролера | M14 — дэма-стужка па-за дэма-зборкай | Э «the menu screen hosts the overlay idle…» |
| Стужка прапускае націсканні паміж піламі (`box-none`) — каментар дэма-стужкі | M22 — стужка блакуе націсканні паміж кнопкамі | Э «the demo build shows the trigger row and plays the…» |
| Піл дэма-стужкі — кнопка з подпісам-словам каталога для сваёй сцэны (чытальнік абвяшчае сцэну, якую піл прайграе) — каментар дэма-стужкі ў `app/menu.tsx` | M143 — подпіс піла заменены на назву сцэны (не слова каталога); M144 — піл больш не кнопка для чытальніка (ролю прыбраная) | Э «the demo build shows the trigger row and plays the…» |
| Дэма-стужка плавае над загалоўкам: верхні край — 52 ад верхняга бяспечнага края (высата шапкі 48 плюс 4); пяць пілаў — адным радам — каментар дэма-стужкі | M145 — дэма-стужка зрушана з-над загалоўка (52 → 252 ад верхняга краю); M157 — дэма-стужка прымацаваная да верхняга краю экрана (52 без бяспечнага краю); M188 — стужка трыгераў стаіць слупком (flexDirection прыбраны) | Э «the demo build shows the trigger row and plays the…»; Э «the trigger row hangs from the safe-area top» |
| Дэма-стужка не паказваецца, пакінуўшы аркуш онбордзінгу — умова ў `app/menu.tsx` (не дакументавана як правіла) | M57 — дэма-стужка павярх онбордзінгу | Э «the demo build shows no trigger row while the…» |

**Гвард здароўя воркера**

| Правіла (дзе запісана) | Мутацыя ў часовай копіі | Тэст, які падае |
|---|---|---|
| Тэст з фейк-таймерамі размацоўвае дрэва да пераходу на сапраўдныя таймеры — каментар гарда ў `app/dragon-overlay-menu.test.tsx` (#568) | M21 — старое цела тэста гадзінніка пад гвардам | суіта падае ў `afterAll` — гвард здароўя воркера |

## Раўнд 5 рэв'ю (2026-12-05)

Пятае рэв'ю па сур'ёзнасці прапусціла PR, гейт якасці тэстаў — зноў не:
табліца была дапоўненая па спісе папярэдняга рэв'ю, але не па каментарах
кода. Рэв'юер прагнаў свае мутацыі і знайшоў у каментарах яшчэ правілы без
тэста, які падае на адкат (#576): лакаль слоў на экране, бурбалка і адметка
знізу «цікаўнасці», дыханне сакрэту, уставкі кораня, рэпліка кожнай сцэны,
лапы пасля кожнага сцэнавага піла, smoothstep. Выпраўленне — адзін каміт
тэстаў (код не змяніўся) разам з поўным пералікам: кожнае
рэчэнне-правіла ў каментарах кампанента, слаёў, кантролера і меню атрымала
радок у табліцы з мутацыяй. Нізкая знаходка таго ж рэв'ю — у design-QA
рэпарце (#578).

```bash
npx jest app/dragon-overlay-menu.test.tsx -t "speak the UI locale" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS app/dragon-overlay-menu.test.tsx
Tests:       5 skipped, 1 passed, 6 total
```

Накладка і дэма-пілы гавораць на мове інтэрфейсу, а не на зашытай: экран
сабраны з англійскай лакаллю — рэпліка і падпіс піла англійскія.

```bash
npx jest components/dragon-overlay.test.tsx -t "bottom mark" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS components/dragon-overlay.test.tsx
Tests:       27 skipped, 1 passed, 28 total
```

Скрынка фігуркі кожнай сцэны стаіць на сваёй адметцы знізу мака, а корань
накладкі запаўняе гаспадара па чатырох краях — ад іх лічацца месцы знакаў.

```bash
npx jest components/dragon-overlay.test.tsx -t "own replica" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS components/dragon-overlay.test.tsx
Tests:       27 skipped, 1 passed, 28 total
```

Кожная сцэна гаворыць сваю рэпліку; словы жывуць па-за SVG, і люстэрка
«цікаўнасці» іх не закранае.

```bash
npx jest components/dragon-overlay.test.tsx -t "box metrics" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS components/dragon-overlay.test.tsx
Tests:       27 skipped, 1 passed, 28 total
```

Каробкі бурбалкі і знакаў нясуць памеры мака (`.speech`, `.secret-marker`,
`.shock-mark`).

### Зліццё `main` і гейт lint (2026-12-11)

За шэсць дзён `main` пайшоў наперад (ESLint-гейт #594, ізаляцыя прадуктавага
кода #600, экран «Гіды» #613), і GitHub пазначыў PR як CONFLICTING. Зліццё
`origin/main` у галіну: каталог паведамленняў рэшаны па дадзеных — абодва
бокі дадавалі запісы ў канец масіва, таму вынік адносна main толькі дадае
запісы дамена `native.dragon`; `docs/human-actions.md` нясе запісы абодвух
бакоў. На злітым дрэве абавязковая праверка `lint` (PR #594) паведаміла ў
кодзе дракона літаралы колераў па-за `components/design-tokens.ts`, а
пашыраць базавую лінію правілы забараняюць. Літаралы перанесены ў
`dragonTones` значэнне ў значэнне: дыджэсты слаёў прынятага набору і ўсе
чаканні суіт засталіся без змен.

```bash
npm run -s lint; echo "lint exit $?"
```

```output
lint exit 0
```

```bash
npx jest components/dragon-overlay.test.tsx -t "accepted set's tones" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS components/dragon-overlay.test.tsx
Tests:       27 skipped, 1 passed, 28 total
```

Тоны знакаў і бурбалкі чытаюцца з токенаў і на рэндэры застаюцца
макаўскімі; дададзена сцвярджэнне колеру цені (`box-shadow` мака). Мутацыі
тонаў у матрыцы перанакіраваны ў файл токенаў, і табліца папоўнена радком
«Тоны дракона — токены» (раздзел «Правілы накладкі ↔ тэст, які падае на
адкат»). Кадры гэтага кода на прыладзе — у раздзеле «Кадры з рэальнай
прылады».

Праверка спасылак на issue (`test/product-zone-hygiene.test.mjs`: ланцуг
лічбаў пасля `#` вышэйшы за бягучы нумар — памылка) спыніла поўны
`ci:local` на злітым дрэве: каментар над новым сцвярджэннем нёс літарал
колару з шасці лічбаў, і шукальнік прачытаў яго як нумар issue. Каментар
перапісаны так, што называе толькі токен (`dragonTones.artShadow`) — код
і сцвярджэнні не змяніліся. Тады ж у табліце выпраўлены шэсць моўных
памылак з ранніх раўндаў («лакаль», «да доляў экрана», «люстэрка іх не
закранае», «цікаўнасць», «старое цела», «правая лапа рэндэрыцца і пры
схаваных лапах»).

## Раўнд 9 рэв'ю (2026-12-12; код і тэсты `f88b2e51`)

Дзявятае рэв'ю не дайшло да вердыкта: яго прагон спыніўся па балансе
ўліковага запісу мадэлі (`REVIEW_FAILED` у каментары PR). Уласны прагон
мутацый рэв'юера (29) паказаў 15 формаў, якія праходзілі ўсе суіты, — яны
сталі прагаламі гэтага раўнда (#576, #622). Да паўторнага запуску зроблены
поўны праход: тэсты на кожную выжылую форму, выбіканне ўласцівасцяў і
яшчэ адзін праход па CSS мака. Выканаўчы код не мяняўся — толькі
каментары; малюнак на экране не змяніўся.

Кожная скрынка пласта — absolute у корані, як у мацы `.dragon`, `.speech`,
хвосцік, `.secret-marker` і `.shock-mark`: месца кожнай — адступы ад
краёў кораня.

```bash
npx jest components/dragon-overlay.test.tsx -t "placed absolutely inside the root" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS components/dragon-overlay.test.tsx
Tests:       27 skipped, 1 passed, 28 total
```

Хвосцік намаляваны ў сваім квадраце 10×9 (`viewBox`): без яго шлях
застаецца 10×9 px у скрынцы, якая расце з адзінкай.

```bash
npx jest components/dragon-overlay.test.tsx -t "carries its tail" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS components/dragon-overlay.test.tsx
Tests:       27 skipped, 1 passed, 28 total
```

Скрынка фігуркі на экране — квадрат з левым краем і адметкай знізу мадэлі
(у мацы `.dragon` бярэ вышыню з прапорцый свайго малюнка).

```bash
npx jest components/dragon-overlay.test.tsx -t "keeps the mockup's bottom mark" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS components/dragon-overlay.test.tsx
Tests:       27 skipped, 1 passed, 28 total
```

Гліфы знакаў — без сямейства: іх малюе сістэмны шрыфт платформы; «✦» — па
цэнтры дыска.

```bash
npx jest components/dragon-overlay.test.tsx -t "marks keep their places" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS components/dragon-overlay.test.tsx
Tests:       27 skipped, 1 passed, 28 total
```

Гадзіннік ідзе па плане, а не фіксаванай паўзай пасля кожнага тыка: крок
да канца вокны ўрэзаны — дваццаць два крокі па 32 мс прыводзяць рэакцыю да
704 мс, дваццаць трэці ідзе на 16 мс (канец вокны ўводу — 720 мс), далей
зноў 32.

```bash
npx jest app/dragon-overlay.test.tsx -t "the clock's frames land on the plan" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS app/dragon-overlay.test.tsx
Tests:       10 skipped, 1 passed, 11 total
```

Аўтасхаванне лічыцца ад трыгера: эфект гадзінніка стартуе на 40 мс
пазней, а рэакцыя ўсё роўна скончваецца на сваёй поўнай працягласці.

```bash
npx jest app/dragon-overlay.test.tsx -t "counts from the trigger" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS app/dragon-overlay.test.tsx
Tests:       10 skipped, 1 passed, 11 total
```

Dismiss пасярод прагону адмяняе і таймер кадраў: пасля яго не заводзіцца
ніводнага новага кадра.

```bash
npx jest app/dragon-overlay.test.tsx -t "cancels the sampler" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS app/dragon-overlay.test.tsx
Tests:       10 skipped, 1 passed, 11 total
```

Dismiss на idle-краме вяртае той самы аб'ект стану.

```bash
npx jest app/dragon-overlay.test.tsx -t "restarts a playing reaction" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS app/dragon-overlay.test.tsx
Tests:       10 skipped, 1 passed, 11 total
```

Кнопка «галава без лап» гуляе сцэну з'яўлення без лап (скрынка 244 з 344,
рот-усмешка), подпіс дэма-піла — без сямейства шрыфта, стужка — адным
радам.

```bash
npx jest app/dragon-overlay-menu.test.tsx -t "plays the reactions" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS app/dragon-overlay-menu.test.tsx
Tests:       5 skipped, 1 passed, 6 total
```

Спіс адхіленняў дапоўнены двума радкамі, вымеранымі па CSS мака. (10)
вышыня знаходкі: у мацы `.secret-marker` — дзіця сцэны меню, якая ідзе ад
шапкі статусу (32 px) да навігацыі (63 px), і яе `top: 58 %` лічыцца ад
сцэны; у кодзе — 58 % вышыні экрана, на 23 px ніжэй. Кожная вышыня коду на
2,3 % менш за маку: знак «?!» на 342 px знізу замест 350.

```bash
node -e 'const scene = 604 - 32 - 63; console.log("scene", scene, "px; finding top: mockup", (32 + 0.58 * scene).toFixed(1), "px, code", (0.58 * 604).toFixed(1), "px; the 350 px mark: code", (350 / 618 * 604).toFixed(1), "px")'
```

```output
scene 509 px; finding top: mockup 327.2 px, code 350.3 px; the 350 px mark: code 342.1 px
```

(11) шрыфт знака «?!»: мака задае Golos 700 на радку 1, у кодзе сямейства
не зададзена. Файл Golos мае «?» і «!», але не мае «✦» — у мацы гэты гліф
таксама малюе сістэмны шрыфт:

```bash
fc-query --format='%{charset}\n' docs/design/brand/outputs/G25.06/fonts/GolosText_400Regular.ttf | node -e 'const ranges=require("fs").readFileSync(0,"utf8").trim().split(/\s+/).map((r)=>r.split("-").map((h)=>parseInt(h,16)));for(const cp of [0x3f,0x21,0x2726])console.log("U+"+cp.toString(16).toUpperCase().padStart(4,"0"),ranges.some(([a,b=a])=>cp>=a&&cp<=b)?"in Golos":"not in Golos")'
```

```output
U+003F in Golos
U+0021 in Golos
U+2726 not in Golos
```

Выбіканне ўласцівасцяў: кожная ўласцівасць стылю накладкі і кожны
JSX-атрыбут прыбраны па чарзе (102 мутацыі). На кодзе да раўнду
(`47445880`) выжылі 27 — 10 правіл, 13 уласцівасцяў гляду дэма-стужкі
(гляд дэма-інструмента, не правіла мака — запісана ў каментары стужкі) і 4
`pointerEvents` дзяцей (падвоенне кораня). На кодзе раўнду выжылі 16 —
12 гляду і 4 `pointerEvents`, ніводнай правілы.

Матрыца на кодзе `f88b2e51` (выканаўчы код — каміт `4b1694b1`: пасля яго
зменены толькі каментары): 215 мутацый, 215 ловяцца. Сярод іх 20 новых:
трынаццаць форм рэв'юера гэтага цыкла — absolute для пяці скрынак,
`viewBox` хвосціка, аўтасхаванне ад трыгера, крок гадзінніка па плане,
cleanup таймера кадраў, dismiss у idle-краме, сцэна кнопкі «галава без
лап», сямейства на гліфах знакаў (на дваіх, па асобнай мутацыі); пяць з
выбікання ўласцівасцяў — вышыня і левы край скрынкі фігуркі, цэнтраванне
«✦» па дзвюх восях, кірунак рада стужкі; і два разам з імі — міжрадковы
знака «?!» і сямейства подпісу дэма-піла. Тры формы рэв'юера з гляду
дэма-стужкі — `zIndex`, колер подпісу, перанос пілаў — не правілы: гляд
дэма-інструмента запісаны каментарам як не правіла мака.

Кадры на прыладзе для кода гэтага раўнда — VERIFIED (2026-12-18, пасля
спарвання тэлефона ўладарам): Metro з `f88b2e51`, той самы dev-client APK.
Шэсць станаў знятыя ў тых жа кропках часу і супастаўленыя з кадрамі
`a677339e`: унутраныя тонаваныя пікселы фігуркі, бурбалкі і знакаў —
2 203 492, змяніліся 38 (0,0017 % — краявыя пікселы дыхання і фаза
руху); скрынкі бурбалкі ў пяці станах тыя самыя; тоны — 0,99–1,01.
Кадры ў папцы evidence — гэтыя шасць; ліст руху — з кода `929214f0`.

## Раўнд 8 рэв'ю (2026-12-12; код і тэсты `4c7b25c6`)

Восьмае рэв'ю па сур'ёзнасці прапусціла PR, гейт якасці тэстаў — WARN: тры
правілы пад задакументаванымі радкамі трымаліся без мутацыі ў спісе
(#576) — крывая непразрыстасці знакаў, цень бурбалкі і знака на Android,
подпіс дэма-пілаў, — і адно Low (#622): у пункце (9) спісу адхіленняў не
было факту пра Android. Спіс закрыты адным камітам; малюнак на экране не
змяніўся.

Непразрыстасць кожнага знака ўсплывае на тым самым smoothstep: на чвэрці
праляту (263,75 мс знаходка, 1228,75 мс «?!») яна роўная 0,15625 —
лінейная крывая дала б 0,25.

```bash
npx jest components/dragon-overlay.test.tsx -t "secret chain plays" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS components/dragon-overlay.test.tsx
Tests:       27 skipped, 1 passed, 28 total
```

На Android цень бурбалкі і знака «?!» — кантур ад `elevation` 3 і 2 у тоне
`artShadow`: там менеджар базавага выгляду з ценявых уласцівасцяў прымае
толькі `elevation`, `shadowColor` і `boxShadow` — размыццё і зрух ён не
чытае.

```bash
node -p 'require("react-native/package.json").version' && grep -o -E 'ViewProps\.[A-Z_]+' node_modules/react-native/ReactAndroid/src/main/java/com/facebook/react/uimanager/BaseViewManagerDelegate.kt | sort -u | grep -E 'SHADOW|ELEVATION|BOX'
```

```output
0.88.1
ViewProps.BOX_SHADOW
ViewProps.ELEVATION
ViewProps.SHADOW_COLOR
```

```bash
npx jest components/dragon-overlay.test.tsx -t "marks keep their places" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS components/dragon-overlay.test.tsx
Tests:       27 skipped, 1 passed, 28 total
```

Факт пра Android дапісаны ў пункт (9) спісу адхіленняў — у загаловак
модуля, у DR4 і ў design-QA; геаметрыя і цень не мяняліся — гэта
рашэнне ўладара.

Подпіс дэма-піла — `ScaledText`: вялікі тэкст расце не далей за
кананічны каэфіцыент G06.05.

```bash
npx jest app/dragon-overlay-menu.test.tsx -t "plays the reactions" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS app/dragon-overlay-menu.test.tsx
Tests:       5 skipped, 1 passed, 6 total
```

Яшчэ два значэнні, якія тэсты трымалі без радка ў табліцы, унесеныя ў яе
разам з мутацыямі: адзінка маштабу (шырыня экрана / 344) для фігуркі і для
бурбалкі і памер хвосціка (10×9u супраць 20×10 у маца).

Матрыца на кодзе `4c7b25c6` (выканаўчы код — каміт `4b1694b1`: пасля яго зменены толькі каментар загалоўка): 195 мутацый, 195 ловяцца. Сярод іх сем новых: тры правілы рэв'юера гэтага цыкла — крывая непразрыстасці знакаў, `elevation` бурбалкі і знака «?!» (па асобнай мутацыі), кап шрыфту подпісу дэма-піла — і два значэнні, якія да гэтага трымаліся тэстамі без радка ў табліцы: адзінка маштабу (для фігуркі і для бурбалкі) і памер хвосціка.

Кадры на прыладзе для кода гэтага раўнда — NOT-VERIFIED: пераздымка шасці
станаў чакае спарвання тэлефона па wireless ADB (крок уладара — у
`docs/human-actions.md`). Кадры ў папцы evidence — з кода `a677339e`.

## Раўнд 7 рэв'ю (2026-12-11; код `4b1694b1`, тэсты `b0042f69`)

Сёмае рэв'ю па сур'ёзнасці прапусціла PR, гейт якасці тэстаў — WARN: восем
правіл пад задакументаванымі радкамі трымаліся без тэста, які падае на
адкат (#576) — адзінаццаць мутацый іншай формы праходзілі ўсе суіты, — і
адно Low (#622): спіс адхіленняў ад мака быў няпоўны. Правы кода паводзін
на экране не мяняюць: лічыльнік `nonce` прыбраны з крамы — перазапуск сцэны
заўсады ішоў праз новы аб'ект стану, цяпер гэта напісана і пінута.

Перазапуск смяняе і таймер аўтасхавання: сцэна, перазапушчаная на 1000 мс,
стаіць на 5600 мс — ужо па канцы першага прагону — і знікае на 6440 мс, па
сваёй поўнай працягласці.

```bash
npx jest app/dragon-overlay.test.tsx -t "a restart cancels" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS app/dragon-overlay.test.tsx
Tests:       10 skipped, 1 passed, 11 total
```

Люстэрка перагортае фігурку вакол сярэдзіны скрынкі: матрыца групы
даслоўная — `[-1, 0, 0, 1, 1024, 0]` з люстэркам, `[1, 0, 0, 1, 0, 0]` без
яго; праверка аднаго знака ў матрыцы не адрозніла б люстэрка вакол краю
скрынкі.

```bash
npx jest components/dragon-overlay.test.tsx -t "mirror flips" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS components/dragon-overlay.test.tsx
Tests:       27 skipped, 1 passed, 28 total
```

Абводка даходзіць да ўзлам SVG: таўшчыня (45 — вочы, 12 — рот, 7 — штрыхі
пальцаў, 18 — контур твару), круглые канцы і колер чытаюцца з рэндэраных
вузлоў.

```bash
npx jest components/dragon-overlay.test.tsx -t "hands every stroked part" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS components/dragon-overlay.test.tsx
Tests:       27 skipped, 1 passed, 28 total
```

Апошні сегмент адкату і абодва сегменты стрыбка знакаў ідуць на smoothstep:
на 1331 мс кут −7,592° і зрух −10,24 px, на 263,75 мс маштаб знаходкі
0,3640625, на 1498,75 мс маштаб «?!» 1,2109375 — лінейная крывая дала б
−7,4° і −10 px, 0,4625 і 1,1875.

```bash
npx jest components/dragon-overlay.test.tsx -t "secret chain plays" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS components/dragon-overlay.test.tsx
Tests:       27 skipped, 1 passed, 28 total
```

Пасля «галавы без лап» сцэнавы піл зноў малюе з лапамі — 13 частак.

```bash
npx jest app/dragon-overlay-menu.test.tsx -t "plays the reactions" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS app/dragon-overlay-menu.test.tsx
Tests:       5 skipped, 1 passed, 6 total
```

Стужка павісе ад верхняга бяспечнага края, а не ад краю экрана: пры inset 50
яе верх — 102.

```bash
npx jest app/dragon-overlay-menu.test.tsx -t "trigger row hangs" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS app/dragon-overlay-menu.test.tsx
Tests:       5 skipped, 1 passed, 6 total
```

Гліфы знакаў — не Caveat: Caveat толькі для маўлення дракона.

```bash
npx jest components/dragon-overlay.test.tsx -t "marks keep their places" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS components/dragon-overlay.test.tsx
Tests:       27 skipped, 1 passed, 28 total
```

Бурбалкі з'яўлення і радасці маюць максімальную шырыну мака — 180.

```bash
npx jest components/dragon-overlay.test.tsx -t "the bubble hugs" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS components/dragon-overlay.test.tsx
Tests:       27 skipped, 1 passed, 28 total
```

Спіс адхіленняў ад мака дапоўнены пяццю радкамі, вымеранымі рэв'юерам у
маце па CSS: цень фігуркі (`drop-shadow` у маца, у кодзе яе няма), другі
цень знаходкі (мяккае свячэнне поруч з кольцам), адзінкі (код лічыць ад
рамкі 344×618, а экран маца ў рамцы 7 px — 330×604), міжрадковы інтэрвал
рэплікі (26u супраць 26,45 px) і крывыя па анімацыях (`ease` для рэплікі і
стрыбкоў, `ease-in-out` для дыхання). Спіс — дзевяць пунктаў — у загалоўку
модуля і ў DR4; геаметрыя і цень не мяняліся — гэта рашэнне ўладара. Два
значэнні, якіх у спісе мутацый не было, пінутыя (`b0042f69`): цень фігуркі
і міжрадковы інтэрвал рэплікі.

```bash
npx jest components/dragon-overlay.test.tsx -t "box metrics" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS components/dragon-overlay.test.tsx
Tests:       27 skipped, 1 passed, 28 total
```

Матрыца на кодзе `b0042f69` (выканаўчы код — `4b1694b1`): 188 мутацый, 188
ловяцца. У спісе даслоўна ўсе адзінаццаць форм мутацый рэв'юера гэтага
цыкла (шырына бурбалак — дзве мутацыі, па адной на сцэну) і чатыры
дададзеныя разам з выпраўленнем: «`state` прыбраны з залежнасцяў эфекта»,
Caveat на другім гліфе, міжрадковы інтэрвал і цень фігуркі.

Кадры на прыладзе для кода гэтага раўнда — NOT-VERIFIED: пераздымка шасці
станаў чакае спарвання тэлефона па wireless ADB (крок уладара — у
`docs/human-actions.md`). Кадры ў папцы evidence — з кода `a677339e`.

## Раўнд 6 рэв'ю (2026-12-11; код `d6d1a509`, тэсты `d6291397`)

Шостае рэв'ю па сур'ёзнасці прапусціла PR, гейт якасці тэстаў — WARN: у
каментарах кода засталося чатыры правілы без тэста, які падае на адкат
(#576), і адно Low (#622) — каментары і табліца называлі даслоўнай копіяй
мака тое, ад чаго код адхіляецца. Дзве праўкі кода паводзін не мяняюць:
мёртвы абмежавальнік `Math.max(12u, …)` прыбраны (з прынятымі анкерамі
левыя краі бурбалак — 122u і 43,5u, ён ніколі не спрацоўваў), літарал
`rgba` дэма-піла перанесены ў токен `dragonTones.demoPillBg` з тым самым
значэннем.

Крок гадзінніка ў мацаванні ідзе па плану выбаркі (32 мс), а не фіксаванай
паўзай: за ўвод 720 мс фігурка прымае не менш за 18 розных позаў.

```bash
npx jest app/dragon-overlay.test.tsx -t "one frame re-renders" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS app/dragon-overlay.test.tsx
Tests:       10 skipped, 1 passed, 11 total
```

Паўторны націск той самой сцэны пачынае яе нанова: трыгер каміціць новы
аб'ект стану, гадзіннік мацавання перазапускаецца на ім, поза вяртаецца да
стартавай.

```bash
npx jest app/dragon-overlay.test.tsx -t "a repeat of the playing scene" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS app/dragon-overlay.test.tsx
Tests:       10 skipped, 1 passed, 11 total
```

Сярэдні сегмент адкату (40 → 65 %) нясе вярчанне, маштаб і абодва зрухі да
пазы спачынку; дыханне даходзіць да піка 1,015; крывая — smoothstep у
кожнай кропцы выкліку; стрыбок знака дасягае 1,25 роўна на 70 %.

```bash
npx jest components/dragon-overlay.test.tsx -t "secret chain plays" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS components/dragon-overlay.test.tsx
Tests:       27 skipped, 1 passed, 28 total
```

Фон дэма-піла — токен, а не літарал у кодзе экрана.

```bash
npx jest app/dragon-overlay-menu.test.tsx -t "plays the reactions" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS app/dragon-overlay-menu.test.tsx
Tests:       5 skipped, 1 passed, 6 total
```

Адхіленні ад прынятага мака руху пералічаны ў загаловку модуля
(`components/dragon-overlay.tsx`) і вынесены ўладару як DR4 — пытанне, якое
чакае рашэння: крывая (smoothstep супраць `cubic-bezier(.2,1.3,.4,1)` з
пералётам), дыханне (сінус ±1,5 % ува ўсіх сцэнах супраць `1 → 1.015 → 1`
у трох), хвосцік бурбалкі, свячэнне знаходкі, вага гліфа «✦», параметры
цені (у раўндзе 7 спіс дапоўнены да дзевяці — гл. вышэй). Каментары і радкі
табліцы больш не называюць гэтыя значэнні
даслоўнай копіяй мака.

Развязка 2026-12-18: уладар прыняў усе адзінаццаць адхіленняў як рашэнне —
код і анімацыя не мяняюцца (`docs/design/brand/decisions.md`, DR4).

Запіс адхіленняў зрабіў іх задакументаванымі правіламі, таму кожнае
пінута (`d6291397` — толькі тэсты і адзін каментар у `app/menu.tsx`): вага
гліфа, чарніла, доля, размыццё і зрух цені, палоса свячэння ад края да края
дыска, дыханне ніжэй за 1. Там жа пінуты каментары дэма-стужкі: піл — кнопка
з подпісам-словам каталога, стужка плавае над загалоўкам.

```bash
npx jest components/dragon-overlay.test.tsx -t "box metrics" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS components/dragon-overlay.test.tsx
Tests:       27 skipped, 1 passed, 28 total
```

Матрыца на кодзе `d6291397` (выканаўчы код — `d6d1a509`): 173 мутацыі, 173
ловяцца, у спісе даслоўна чатыры мутацыі рэв'юера гэтага цыкла і
дванаццаць мутацый блока пра адхіленні.

Кадры на прыладзе для кода гэтага раўнда — NOT-VERIFIED: спарванне
тэлефона па wireless ADB згублена пасля перазагрузкі тэлефона, пераздымка
шасці станаў чакае спарвання. Кадры ў папцы evidence — з кода `a677339e`.
Пасля яго выканаўчы код змянілі дзве праўкі без змены паводзін (мёртвы
абмежавальнік левага краю бурбалкі; літарал фону дэма-піла заменены токенам
з тым самым значэннем); абедзве пінутыя тэстамі.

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
Tests:       27 skipped, 1 passed, 28 total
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
Tests:       10 skipped, 1 passed, 11 total
```

Аўтасхаванне чакае канца выхаду: за 120 мс да поўнай працягласці накладка
яшчэ змантаваная, згасае і падае; поўная працягласць яе размацоўвае без
чыёй-небудзь каманды dismiss.

```bash
npx jest app/dragon-overlay-menu.test.tsx -t "plays the reactions" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS app/dragon-overlay-menu.test.tsx
Tests:       5 skipped, 1 passed, 6 total
```

Кожны дэма-піл выклікае сваю сцэну: сцэна пазнаецца па намаляваным —
скрынка фігуркі, люстэрка, рот, знаходка, — а не па стану крамы; падпіс
піла — слова каталога для сваёй сцэны.

```bash
npx jest components/dragon-overlay.test.tsx -t "verbatim" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS components/dragon-overlay.test.tsx
Tests:       27 skipped, 1 passed, 28 total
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
Tests:       27 skipped, 1 passed, 28 total
```

Уласцівасць перабірае ўсе чатыры рэакцыі з крокам 8 мс: дзе поза рухаецца,
наступны кадр не далей чым за 32 мс. Рэверт-праверка: былыя вокны сакрэту
падаюць на ёй (`800 → 1150` замест `832`).

```bash
npx jest app/dragon-overlay.test.tsx -t "one frame re-renders the pose container alone" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS app/dragon-overlay.test.tsx
Tests:       10 skipped, 1 passed, 11 total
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
Tests:       10 skipped, 1 passed, 11 total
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
Tests:       27 skipped, 1 passed, 28 total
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
Tests:       27 skipped, 1 passed, 28 total
```

Тэст гадзінніка на меню параўноўвае позу да крока і пасля, а не з лічбай,
якая і так не роўная стартавай позе:

```bash
npx jest app/dragon-overlay-menu.test.tsx -t "overlay clock moves the peek" 2>&1 | grep -E "^PASS|Tests:" | sed -E 's/ \([0-9.]+ s\)$//'
```

```output
PASS app/dragon-overlay-menu.test.tsx
Tests:       5 skipped, 1 passed, 6 total
```

Рэверт-праверкі гэтых выпраўленняў — у табліцы «Правілы накладкі ↔ тэст,
які падае на адкат» (раздзел вышэй): выраз у контуры падбародка, старыя
мацаванні скрынак, мёртвы гадзіннік — кожны са сваім тэстам.

## Кадры з рэальнай прылады

Прылада: realme RMX3840, Android 16 (wireless ADB), цёмная тэма; кадры
зняты 2026-12-18. JS — Metro з HEAD `f88b2e51` (тоны — токены; геаметрыя і
рух — код раўнду 3 рэв'ю `929214f0` без змен), `EXPO_PUBLIC_DEMO_MODE=1`
(дэма-трыгеры бачныя толькі ў дэма-зборках). Кэш бандла на прыладзе
правераны: `files/DevLauncherApp-BridgelessReactNativeDevBundle.js` запісаны
у момант запуску (2026-12-18 16:32), у ім 29 уваходжанняў `dragonTones`, а модуль
крамы каля `showDragonInvite` — без лічыльніка `nonce`: прызнак кода
пасля `4b1694b1`.
APK — dev-client arm64-v8a `by.kudy.app` (усталяваны 2026-12-03, sha256
`4671927c846fdaaa61a666e5b45c762804d69c8a119bd78560516a370b610a98`);
у зліцці `main` у package.json дадаліся толькі lint-скрыпты і
dev-залежнасць ESLint — натыўныя ўваходы білду (залежнасці рантайму,
app.config.js, плагіны, рэсурсы іконак/сплэшу) не мяняліся, таму натыўная
частка супадае з білдам гэтага HEAD.

```bash {image}
![З'яўленне знізу: галава з усмешкай, рэпліка Caveat](../design-qa/evidence/dragon-overlay-2026-11-30/1-invite-settled.png)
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

Шэсць станаў знятыя на кодзе гэтага head (2026-12-18) і супастаўленыя з
кадрамі кода `a677339e`: унутраныя тонаваныя пікселы фігуркі, бурбалкі
і знакаў — 2 203 492, змяніліся 38 (0,0017 % — краявыя
пікселы дыхання: 1 у кадры здзіўлення, 37 у астатніх); у пяці станах з рэплікай
скрынка бурбалкі тая самая; у кадры здзіўлення, знятым пасярод анімацыі,
розніца толькі ад фазы руху. Колькасць пікселяў кожнага тона —
0,99–1,01 (разам тонаваных пікселяў: 5 059 249 і 5 052 762).
Адрозненні па ўсёй вобласці экрана (5,03–6,65 %) — ад амбіентнага
руху кавалкаў карты меню і дыхання. Лічбы — у design-QA рэпарце. Кадры
кода раўндаў 6–8 не здымаліся асобна: іх правкі ўваходзяць у гэты код.

### Рух сакрэту: схаваны старт, бесперапынны ўвод

```bash {image}
![Сакрэт на прыладзе: 14 кадраў праз ~250 мс, ад старта да дыхання](../design-qa/evidence/dragon-overlay-2026-11-30/6-secret-motion-burst.png)
```

Кадры руху — з кода `929214f0`; код руху пасля не мяняўся. Чатырнаццаць
сырых кадраў зняты на самай прыладзе адразу пасля націску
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
NOT-VERIFIED (указанне ўладальніка: усё тэставанне — на прыладзе праз
wireless ADB). Заўвагі ўладальніка (бурбалка блізка да фігуркі, названыя
анімацыі) унесены ў гэтым жа PR; рашэнні запісаны ў
`docs/design/brand/decisions.md#dragon-option-a`.
