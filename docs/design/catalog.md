# Каталог дызайну KUDY

Адна старонка, дзе відаць увесь дызайн: які экран ёсць у дадатку, які макет для яго апошні, што прынята ўладальнікам і што яшчэ чакае рашэння. Базавы HTML-каталог і яго рэестр звераныя з GitHub `main` 18.11.2026 перад дадаваннем пазначанай прапановы #257; да зліцця гэтыя дапаўненні існуюць толькі ў працоўнай галіне.

Паглядзець і паклікаць макеты можна ў [галерэі](catalog.html). Яна чытае гэты файл, таму запусці з кораня рэпазіторыя просты сервер і адкрый `http://127.0.0.1:4400/docs/design/catalog.html`:

```sh
python docs/design/production/tools/serve.py
```

Сервер [serve.py](production/tools/serve.py) забараняе браўзеру трымаць старыя копіі файлаў; са звычайным `python -m http.server` пасля змен макета браўзер можа паказаць новую старонку са старымі стылямі.

Фінальныя макеты, якія ідуць ва ўкараненне, ляжаць у папцы [production](production/README.md).

Каталог нічога не ўхваляе. Рашэнні запісаныя ў [рэестры рашэнняў](brand/decisions.md) і ў вердыктах уладальніка ў issues; правілы выгляду — у [візуальным каноне](visual-language.md). Калі каталог разыходзіцца з імі, слушныя яны, а каталог трэба паправіць.

**Абавязковае правіла каталога (рашэнне ўладальніка 18.11.2026).** Адзіны пункт уваходу для ўсіх макетаў, уключаючы чарнавікі, тэсты, іконкі і анімацыі, — [HTML-каталог](catalog.html) з гэтым файлам як адзіным рэестрам. Перад працай звярай каталог і зацверджаны макет патрэбнага экрана з актуальнай `main` на GitHub; калі актуальнасць не правераная, новыя візуальныя генерацыі спыняюцца. Новыя іконкі ствараюцца **толькі ў кантэксце існага зацверджанага HTML-макета** на аснове агульных кампанентаў, як яго выразна пазначаны варыянт, і адразу рэгіструюцца ў гэтым каталогу. Нельга рабіць асобныя `catalog-*.html` / `catalog-*.md`, незалежныя галерэі, самастойныя дэманстрацыйныя тэлефоны ці выявы, якія выдаюцца за выгляд экрана. Прыняты макет з `main` не перазапісваецца незацверджаным эксперыментам. Ранейшыя старонкі параўнання могуць заставацца толькі як пазначаныя гістарычныя тэсты **ў гэтым жа каталогу**, не як асобны працэс узгаднення. Прысутнасць у каталогу не азначае ўхвалення.

Статусы:

- **Прынята** — ёсць запісанае рашэнне ўладальніка.
- **Часткова** — прынятая толькі названая частка.
- **Прапанова** — макет ёсць, вердыкту няма.
- **Гісторыя** — адхілена або заменена пазнейшым матэрыялам.
- **Няма макета** — экран ёсць толькі ў кодзе або толькі ў плане.

## 1. Аснова

| Дакумент | Што задае | Статус |
|---|---|---|
| [Візуальны канон](visual-language.md) | Колеры, шрыфты, інтэрвалы, карткі, кнопкі, маркеры, панэль Run | Прынята |
| [Цёмная тэма](dark-theme.md) | Цёмныя значэнні і паводзіны тэмы | Прынята (DT-1…DT-6) |
| [Схемы экранаў і пераходаў](screens-and-transitions.md) | Адкуль і куды вядзе кожны экран, станы | Прынята; уваход апісаны праз Explore — гл. раздзел 5 |
| [Рэестр рашэнняў](brand/decisions.md) | Рашэнні ўладальніка з датамі | Дзейны рэестр |
| [Брыф «Атлас знаходак»](brand/atlas-brief.md) | Характар і сэнс брэнда | Прынятая аснова (B01–B03) |
| [Сінтэз патрабаванняў 17.10](brand/2026-10-17-requirements-synthesis.md) | Зводка патрабаванняў да дызайну | Часткова: D1–D4 |
| [Канцэпцыя налад](settings/2026-10-17-settings-concept.md) | Блокі экрана налад | Часткова: S1–S3 |

## Раздзелы галоўнага меню

Якую задачу вырашае кожны раздзел. Канчатковая раскладка меню і месца для «Пра горад» яшчэ адкрытыя.

- **Гіды** — выбар аўдыяпрагулкі: маршрут, працягласць, кропка старту і запуск.
- **Побач** — што цікавага вакол мяне зараз: мапа бліжэйшых знаходак, кароткія гісторыі і падказкі, на што паглядзець на месцы.
- **Чым заняцца** — асобны раздзел, які напаўняецца кантэнтам. На першым экране прапануюцца гатовыя аўтарскія планы пад сітуацыю, а час, тэма і сезон дапамагаюць удакладніць выбар. Першы прыклад ужо ёсць — «Гданьск за паўдня»: аўдыяпрагулка і прыпынак у манастыры, 65–100 хвілін з пераходам. «Гадзіна да цягніка» і «Што рабіць у дождж» — ідэі для напаўнення. «Падборка» адкрывае падрабязнасці канкрэтнага плана ўнутры гэтага раздзела.
- **Пра горад** — практычны даведнік у асобным раздзеле з каруселлю: «Аэрапорт», «Транспарт і білеты», «Дзе што ў горадзе», «Ежа і аплата», «Картка і музеі». Раздзел «Побач з горадам» (Мальбарк, Сопат і Гдыня) пераносіцца ў галоўнае меню ([рашэнне M10](brand/decisions.md#m10)). Асноўная даведка даступная без сеткі, а актуальныя расклады і квіткі адкрываюцца ў афіцыйных сэрвісах. Збор і праверка матэрыялаў — [#200](https://github.com/kudy-vk/KUDY/issues/200), дызайн экрана — [#202](https://github.com/kudy-vk/KUDY/issues/202), перанос у дадатак — [#252](https://github.com/kudy-vk/KUDY/issues/252), змест раздзелаў — [#253](https://github.com/kudy-vk/KUDY/issues/253)–[#257](https://github.com/kudy-vk/KUDY/issues/257).

Прапанова агента, якая чакае вердыкту: усё, што мае месца ў горадзе, паказваецца на адной мапе ў «Побач» са слаямі, а не на асобных мапах у кожным раздзеле. Слаі пераключаюцца значкамі на мапе: пачаткі маіх маршрутаў з пазнакай платнага, месцы; новы від кропак (кавярні, аглядныя пляцоўкі) дадаецца яшчэ адным значком. Іншыя раздзелы адкрываюць гэтую ж мапу з патрэбным слоем.

## 2. Экраны

Шапка дзесяці ўнутраных паверхняў з [#214](https://github.com/kudy-vk/KUDY/issues/214) укаранёная ў [pull request 610](https://github.com/kudy-vk/KUDY/pull/610), злітым 07.12.2026. Гэта не вердыкт па астатніх частках макетаў. Android E2E не запускаўся, ручная прыёмка на прыладзе не пацверджана: уладальнік дазволіў merge без іх.

| Экран | У дадатку | Апошні макет | Статус макета | Адкрыта |
|---|---|---|---|---|
| Застаўка з анімацыяй | [app/index.tsx](../../app/index.tsx), [animated-splash.tsx](../../components/animated-splash.tsx) | [Канон §3](visual-language.md) | Прынята 2026-10-28 | Шрыфт надпісу — працоўны |
| Выбар мовы пры першым уваходзе | [controllers/uiLocaleStore.ts](../../controllers/uiLocaleStore.ts), [app/menu.tsx](../../app/menu.tsx) | [Прапанова выбару мовы](production/language-onboarding.html) | Прапанова | Адзін раз пры першым запуску (калі ў кэшы яшчэ няма `settings.ui_locale`): бясконцая інерцыйная карусель паверх жывой карты галоўнага экрана, дзе ўсе 13 моў роўныя (у двух варыянтах для параўнання: «Кола медальёнаў» як у «Пра горад» і «Карткавая карусель» білетаў, плюс праверка паўторнага запуску з кэшам) |
| Галоўнае меню | [app/menu.tsx](../../app/menu.tsx), [city-map-menu.tsx](../../components/city-map-menu.tsx) | [Фінальны макет](production/menu.html), [архіў варыянтаў](production/menu-polish.html), [пяць частак карты](brand/outputs/menu-map-city-only/index.html), [свячэнне](brand/outputs/menu-glow-options/index.html), [подпісы і станы](brand/outputs/MAP-05/specimen.html) | Прынята 2026-11-27. Пяць актыўных кварталаў з атласнымі стужкамі, фон «мора і космас» і бурштынавае раскрыццё пры зборцы | У полі «Свячэнне» фінальнага макета ёсць прапанова «Бляск на лініях фону» пасля зборкі. Футэр ([#97](https://github.com/kudy-vk/KUDY/issues/97)) |
| Галоўнае меню — іконка налад | [Класічная шасцярня (A, выбар уладальніка)](production/menu.html#settings-icon-gear), [шасцярня з компасам](production/menu.html#settings-icon-medallion), [кола налад з насечкамі](production/menu.html#settings-icon-wheel) | [Фінальны макет-аснова](production/menu.html) | Прынята 2026-11-29 (A) | Уладальнік выбраў варыянт A ў [рашэнні](https://github.com/kudy-vk/KUDY/issues/523#issuecomment-7249331471). У [задачы інтэграцыі](https://github.com/kudy-vk/KUDY/issues/537) чакае асобная праца ў дадатку. |
| Гіды | [app/city/[id]/guides.tsx](../../app/city/%5Bid%5D/guides.tsx) | [Фінальны макет](production/guides.html), [Паліроўка](production/guides-polish.html), [Каталог гідаў](brand/outputs/GUIDES-catalog/prototype.html), [Шапка #214 — укаранёна](production/guides.html#header-214), [#217 — зацверджаны макет](production/guides.html#owner-217) | Прынята 2026-12-07 (#217); шапка #214 укаранёная ([pull request 610](https://github.com/kudy-vk/KUDY/pull/610)) | [Рашэнні #217](https://github.com/kudy-vk/KUDY/issues/217#issuecomment-7478174078), [зацвярджэнне](https://github.com/kudy-vk/KUDY/issues/217#issuecomment-7478569205). Шапка «Гіды», фота або гравюра, факты, умоўныя фільтры і панарама; у [guides-polish.html](production/guides-polish.html) дададзеныя час і колькасць кропак у картку, гравюрная мініяцюра замест іконкі файла, сумленныя фільтры без пустой заглушкі і выразныя моўныя пазнакі |
| Прэв'ю гіда | [app/route/[id].tsx](../../app/route/%5Bid%5D.tsx) | [Фінальны макет](production/preview.html), [Паліроўка](production/preview-polish.html), [G25.07](brand/outputs/G25.07/contact-sheet.html), кадры C, D, M, N, O, [Шапка #214 — укаранёна](production/preview.html#header-214) | Часткова: шапка прынятая і ўкаранёная ([pull request 610](https://github.com/kudy-vk/KUDY/pull/610)); астатні макет — прапанова | Кнопка загрузкі і старту ([#100](https://github.com/kudy-vk/KUDY/issues/100)); у [preview-polish.html](production/preview-polish.html) дададзеная картка выбару мовы з яўнымі подпісамі «Тэкст»/«Аўдыё», стартавая кропка на міні-карце, лічыльнік на кнопцы «Паказаць усе кропкі (N)» і подпіс дзеяння на ніжняй паліцы |
| Run | [app/run/[id].tsx](../../app/run/%5Bid%5D.tsx) | [Фінальны макет](production/run.html), [Паліроўка](production/run-polish.html), [Карткі паміж кропкамі](brand/outputs/RUN-card-states/prototype.html); [G25.07](brand/outputs/G25.07/contact-sheet.html), кадры F, G, H, [Шапка #214 — укаранёна](production/run.html#header-214) | Часткова: шапка прынятая і ўкаранёная ([pull request 610](https://github.com/kudy-vk/KUDY/pull/610)); астатні макет — прапанова | Play і Pause ([#98](https://github.com/kudy-vk/KUDY/issues/98)); банер у Run; у [run-polish.html](production/run-polish.html) меню сесіі `⋮` перанесенае ў шапку далей ад кнопкі гуку і банера, дададзеныя ўкладкі `Агляд · Тэкст · Кропкі (5)`, таймер аўдыё і нумар кропкі |
| Завяршэнне прагулкі | Асобнага маршруту няма | [Фінальны макет](production/end.html), [Паліроўка](production/end-polish.html), [G25.07](brand/outputs/G25.07/contact-sheet.html), кадр J, [Шапка #214 — укаранёна](production/end.html#header-214) | Часткова: шапка прынятая і ўкаранёная ([pull request 610](https://github.com/kudy-vk/KUDY/pull/610)); астатні макет — прапанова | У [end-polish.html](production/end-polish.html) запрашэнне ацаніць паднятае над спісам непраслуханых гісторый, доўгі спіс згортваецца пасля 3 гісторый, дададзены выхад да гідаў горада |
| Ацэнка | [app/feedback.tsx](../../app/feedback.tsx) | [Фінальны макет](production/feedback.html), [Паліроўка](production/feedback-polish.html), [G25.07](brand/outputs/G25.07/contact-sheet.html), кадр K, [Шапка #214 — укаранёна](production/feedback.html#header-214) | Часткова: шапка ўкаранёная ([pull request 610](https://github.com/kudy-vk/KUDY/pull/610)); пяць зорачак замест лічбаў ([#39](https://github.com/kudy-vk/KUDY/issues/39), у дадатку з [PR #203](https://github.com/kudy-vk/KUDY/pull/203)) | Астатні выгляд формы; у [feedback-polish.html](production/feedback-polish.html) дададзеныя кнопка «Прапусціць» у шапцы, лічыльнік прычын `1 з 3`, чалавечая назва мовы і падпісаная ніжняя паліца адпраўкі |
| KUDY (гісторыя прагулак) | [app/(tabs)/my.tsx](../../app/%28tabs%29/my.tsx) | [Фінальны макет](production/my.html), [G25.07](brand/outputs/G25.07/contact-sheet.html), кадры L, Q, [Шапка #214 — укаранёна](production/my.html#header-214) | Часткова: шапка прынятая і ўкаранёная ([pull request 610](https://github.com/kudy-vk/KUDY/pull/610)); астатні макет — прапанова | Уваход з меню: актыўны маршрут `/my` — усе пяць кварталаў карты меню працуюць ([рашэнне 2026-11-27](brand/decisions.md#menu-atlas-2026-11-27)) |
| Налады | [Налады і гісторыя](../../app/%28tabs%29/my.tsx) ([#51](https://github.com/kudy-vk/KUDY/issues/51)) | [Папярэдні макет](production/settings.html), [Макет налад](settings/settings-sheet.html), [Кампактныя налады · прапанова](production/settings.html#compact), [Атлас · прапанова](production/settings.html#atlas), [Атлас з медальёнамі · прынята](production/settings.html#medals) | Прынята: выгляд «Атласа з медальёнамі» (S4) | Перанос у дадатак і выпуск запланаваных функцый — асобныя задачы |
| Побач | [app/map.tsx](../../app/map.tsx) | [Фінальны макет](production/nearby.html), [G25.07](brand/outputs/G25.07/contact-sheet.html), кадр P, [Шапка #214 — укаранёна](production/nearby.html#header-214) | Часткова: шапка прынятая і ўкаранёная ([pull request 610](https://github.com/kudy-vk/KUDY/pull/610)); астатні макет — прапанова | — |
| Чым заняцца | [app/discovery.tsx](../../app/discovery.tsx) | [Фінальны макет](production/discovery.html), [G25.07](brand/outputs/G25.07/contact-sheet.html), кадр B, [Шапка #214 — укаранёна](production/discovery.html#header-214) | Часткова: шапка прынятая і ўкаранёная ([pull request 610](https://github.com/kudy-vk/KUDY/pull/610)); астатні макет — прапанова | Гатовыя аўтарскія планы на першым экране — кірунак напаўнення |
| Месца | [app/place/[id].tsx](../../app/place/%5Bid%5D.tsx) | [Фінальны макет](production/place.html), [Шапка #214 — укаранёна](production/place.html#header-214) | Часткова: шапка прынятая і ўкаранёная ([pull request 610](https://github.com/kudy-vk/KUDY/pull/610)); астатні макет — прапанова | — |
| Месца — H2, картка «Момант» | [app/place/[id].tsx](../../app/place/%5Bid%5D.tsx) | [Параўнанне з кодам](production/place.html#h2-compare), [A — цёплая картка](production/place.html#h2-a), [B — цёплая ўстаўка](production/place.html#h2-b), [C — цёплая шапка](production/place.html#h2-c) | Прынята на гэты этап: [B — цёплая ўстаўка](https://github.com/kudy-vk/KUDY/issues/41#issuecomment-7282522889) | Аднолькавыя тэйзер і дзеянні ва ўсіх узорах; код не зменены, звычайны стан макета захаваны. Паліроўка на рэальных дадзеных — асобна; астатнія пытанні G25.06 адкрытыя. |
| Падборка | [app/collection/[id].tsx](../../app/collection/%5Bid%5D.tsx) | [Фінальны макет](production/collection.html), [Шапка #214 — укаранёна](production/collection.html#header-214) | Часткова: шапка прынятая і ўкаранёная ([pull request 610](https://github.com/kudy-vk/KUDY/pull/610)); астатні макет — прапанова | Гэта падрабязнасці канкрэтнага плана ўнутры «Чым заняцца», не асобны раздзел |
| Пра горад | [app/city/[id]/about.tsx](../../app/city/%5Bid%5D/about.tsx) | [Фінальны макет](production/about.html) | Часткова: кола раздзелаў з інерцыяй і медальёны карты прынятыя 2026-11-12 ([M9](brand/decisions.md#m9)); змест раздзелаў — чарнавы | Змест пяці раздзелаў ([#253](https://github.com/kudy-vk/KUDY/issues/253)–[#257](https://github.com/kudy-vk/KUDY/issues/257)); перанос у дадатак ([#252](https://github.com/kudy-vk/KUDY/issues/252)), цяпер там экран з [#200](https://github.com/kudy-vk/KUDY/issues/200); якая частка меню адкрывае экран ([#259](https://github.com/kudy-vk/KUDY/issues/259)) |
| Пра горад — варыянт #257 | [app/city/[id]/about.tsx](../../app/city/%5Bid%5D/about.tsx) | [Інтэрактыўны макет](production/about-257.html) | Прынята: выгляд ([M14](brand/decisions.md#m14)); PR [#332](https://github.com/kudy-vk/KUDY/pull/332) зліты па камандзе ўладальніка 18.11.2026 | Варыянт створаны на аснове кананічнага экрана «Пра горад»; у коле чатыры раздзелы. Медальёны кола, карткі і згортванні — агульныя кампаненты дадатку ([M9](brand/decisions.md#m9), [візуальны канон](visual-language.md) §5). Кірунак аэрапорта — дзве карткі «самалёт → Гданьск» і наадварот: горад з прапановы перамаляваны лініяй панарамы, абраная картка — як абраны медальён. Каляровыя медальёны і каляровыя кнопкі кірунку прыбраныя як несумяшчальныя з дадаткам. Змест #257 чакае асобнага рашэння ([#257](https://github.com/kudy-vk/KUDY/issues/257)). |
| Пра горад — паліроўка (усе 4 раздзелы) | [app/city/[id]/about.tsx](../../app/city/%5Bid%5D/about.tsx) | [Прапанова паліроўкі](production/about-polish.html) | Прапанова | Паліроўка ўсіх чатырох раздзелаў «Пра горад» (26.11.2026): (1) «Аэрапорт» — цёплы падсвечаны фон абранай карткі кірунку ў цёмнай тэме, кароткія подпісы напрамку, радкі-арыенціры ў закрытых кроках 1–2–3, выраўнаваная лінія паміж кружкамі, картка `KT` над спасылкамі са стрэлкай `⌄` і кнопкай `↗`; (2) «Транспарт» — кароткія радкі са значкамі замест абзацаў, адзіны стандарт згортвання для `Jestem z Gdańska`, мятныя іконкі ў цёмнай тэме і паўтлустыя назвы дадаткаў; (3) «Раёны і карта» — картка выбранага месца адразу пад картай перад перамыкачамі слаёў і чысты спіс зон без укладзеных рамак; (4) «Ежа і аплата» (#256) — без падвойных укладзеных `(i)`-калапсаў унутры акардэонаў, пілюлі для курсаў валют і адзіныя чыстыя радкі кантараў, начных месцаў і дастаўкі. |
| Explore | [app/(tabs)/explore.tsx](../../app/%28tabs%29/explore.tsx) | [G25.07](brand/outputs/G25.07/contact-sheet.html), кадр A | Гісторыя як уваход: заменены меню ([#42](https://github.com/kudy-vk/KUDY/issues/42), п. 1) | Роля экрана пасля меню |
| Вэб-версія | `web/` | [G25.07](brand/outputs/G25.07/contact-sheet.html), кадры W–Z | Адкладзена ўладальнікам ([#96](https://github.com/kudy-vk/KUDY/issues/96)) | Увесь выгляд |

## 3. Агульныя дэталі

| Дэталь | Што ёсць | Статус | Адкрыта |
|---|---|---|---|
| Іконкі інтэрфейсу | У кодзе адзін набор Lucide праз [canon-icon.tsx](../../components/canon-icon.tsx); [інвентар G25.04](../agent-tasks/results/G25.04.md) | Часткова: «пераважна іконкі без бачных подпісаў», стыль выбіраецца па кожным элеменце ([#39](https://github.com/kudy-vk/KUDY/issues/39)) | [#98](https://github.com/kudy-vk/KUDY/issues/98), [#99](https://github.com/kudy-vk/KUDY/issues/99), [#100](https://github.com/kudy-vk/KUDY/issues/100) |
| Шапка: «Назад» і вяртанне да прагулкі | [back-button.tsx](../../components/back-button.tsx), [walk-button.tsx](../../components/walk-button.tsx) | Часткова: прынцып прыняты ([#42](https://github.com/kudy-vk/KUDY/issues/42), п. 6–7) | Выгляд і месца ([#99](https://github.com/kudy-vk/KUDY/issues/99)) |
| Карткі, кнопкі, чыпы | Канон §5; [узоры G25.06](brand/outputs/G25.06/contact-sheet.html) | Часткова: K1–K3 | Паіменны прагляд ([#41](https://github.com/kudy-vk/KUDY/issues/41)) |
| Маркеры мапы | Канон §5; [markers.svg](brand/outputs/G25.06/markers.svg); знакі станаў у [фінальным макеце Run](production/run.html) | Прынята: каляровыя кружкі з тэкставымі станамі ([#39](https://github.com/kudy-vk/KUDY/issues/39), п. 4); знак стану замест літары — M7 | Сінхранізацыя канона §5 з M7 |
| Кампас | [Макет G25.04](brand/outputs/G25.04/kudy-compass-mock.svg) | Прынята: кампаса няма ў першым рэлізе ([#39](https://github.com/kudy-vk/KUDY/issues/39), п. 1) | — |
| Рэкламны банер | [Даследаванне ADS-01](../agent-tasks/results/ADS-01.md), [дошка](brand/outputs/ADS-01/specimen.html) | Часткова: банер заўсёды ўнізе экрана — M6; рэклама ў дадатку не ўключаная | Інтэграцыя ([#101](https://github.com/kudy-vk/KUDY/issues/101)); на якіх экранах, акрамя галоўнага, «Гідаў» і Run, ёсць банер |
| Колеры гліны і бурштыну | [Дошка G25.01](brand/outputs/G25.01/board.html) | Прапанова (B04.1–B04.3) | [#36](https://github.com/kudy-vk/KUDY/issues/36) |
| Назвы раздзелаў | [Наборы назваў](brand/outputs/G25.02/naming-sets.html), [гласарый](brand/outputs/G25.02/glossary.md) | Часткова: «Мае знаходкі» (B06.1) | [#37](https://github.com/kudy-vk/KUDY/issues/37) |
| Дракон | Прыняты дракон — іконка «медны дракон з абрамленнем» (`assets/kudy-icon/`) і вектарны цмок застаўкі, разабраны на лапы, галаву, вочы і рот (`assets/kudy-splash/dragon-paths.json`); [позы G25.03](brand/outputs/G25.03/contact-sheet.html) — толькі прапановы | Прынята: дракон застаецца (рашэнне 2026-11-11, пацверджана 2026-11-17; [#204](https://github.com/kudy-vk/KUDY/issues/204)); іконка (2026-10-26), застаўка (2026-10-28), роля (B02.1, D4) | [#205](https://github.com/kudy-vk/KUDY/issues/205) — дракон па экранах, толькі па рэшце часу і пасля ўзгаднення дызайну; [#206](https://github.com/kudy-vk/KUDY/issues/206) — не патрэбная пасля рашэння захаваць дракона |
| Памятныя прадметы | [Узоры G25.05](brand/outputs/G25.05/contact-sheet.html) | Прапанова | [#40](https://github.com/kudy-vk/KUDY/issues/40) |
| Іконка дадатку | `assets/kudy-icon/`; канон §3 | Прынята (2026-10-26, I1) | — |
| Узоры для праверкі выгляду | [baselines](../design-qa/baselines/README.md): картка гіда і Explore | Знятыя, уладальнікам не ўхваленыя | [#87](https://github.com/kudy-vk/KUDY/issues/87) |

## 4. Папкі з матэрыяламі

Усе папкі ляжаць у `docs/design/brand/outputs/`.

| Папка | Што ўнутры | Статус |
|---|---|---|
| [menu-map-city-only](brand/outputs/menu-map-city-only/index.html), [агляд частак](brand/outputs/menu-map-city-only/proof.html), [апісанне](brand/outputs/menu-map-city-only/README.md) | Пяць частак карты, зборка, кампанент для дадатку | Прынята: абводка ўладальніка 2026-10-31 |
| [menu-glow-options](brand/outputs/menu-glow-options/index.html), [апісанне](brand/outputs/menu-glow-options/README.md) | Пяць варыянтаў свячэння пасля зборкі | Прынята: варыянт 1, бурштынавы |
| [MAP-05](brand/outputs/MAP-05/specimen.html) | Подпісы, іконкі і станы частак меню | Прапанова |
| [MAP-03](brand/outputs/MAP-03/README.md) | Геаметрыя частак і яе праверка | Тэхнічны вынік, змержаны |
| [MAP-02](brand/outputs/MAP-02/cutout-preview.html), [апісанне](brand/outputs/MAP-02/WORK-ASSET.md) | Карта-аснова, выразка, вектар | Працоўны асет; дакладнасць карты і перыяд адкрытыя |
| [ADS-01](brand/outputs/ADS-01/specimen.html) | Дзве раскладкі банера пад меню | Гісторыя ў частцы раскладкі: заменена M1 |
| [GUIDES-catalog](brand/outputs/GUIDES-catalog/prototype.html), [апісанне](brand/outputs/GUIDES-catalog/README.md) | Экран «Гіды» | Прапанова |
| [RUN-card-states](brand/outputs/RUN-card-states/prototype.html), [апісанне](brand/outputs/RUN-card-states/README.md) | Карткі Run паміж кропкамі | Прапанова |
| [G25.07](brand/outputs/G25.07/contact-sheet.html) | Макеты асноўных экранаў, тэлефон і вэб | Часткова: гл. раздзел 2; вэб адкладзены |
| [G25.06](brand/outputs/G25.06/contact-sheet.html) | Кампаненты і іх станы | Часткова: K1–K3, H2 B на гэты этап ([#556](https://github.com/kudy-vk/KUDY/pull/556)) |
| [G25.05](brand/outputs/G25.05/contact-sheet.html) | Памятныя прадметы і іх станы | Прапанова |
| [G25.04](brand/outputs/G25.04/contact-sheet.html) | Іконкі і кампас | Часткова: вердыкт у [#39](https://github.com/kudy-vk/KUDY/issues/39) |
| [G25.03](brand/outputs/G25.03/contact-sheet.html) | Позы і голас дракона | Часткова: роля |
| [G25.02](brand/outputs/G25.02/naming-sets.html) | Назвы меню і слоўнік | Часткова: B06.1 |
| [G25.01](brand/outputs/G25.01/board.html) | Колеры, шрыфты, матэрыял | Прапанова: B04.1–B04.3 |
| [G25.09](brand/outputs/G25.09/contact-sheet.html), [экраны для крам](brand/outputs/G25.09/store-screens.html), [картка для сацсетак](brand/outputs/G25.09/social-card.html), [QR-запрашэнне](brand/outputs/G25.09/qr-invitation.html), [вэб-уводзіны](brand/outputs/G25.09/web-intro.html), [апісанне](brand/outputs/G25.09/README.md) | Шаблоны для крам, сацсетак, QR | Прапанова ([#43](https://github.com/kudy-vk/KUDY/issues/43)) |
| [G24.02](brand/outputs/G24.02/compare.html) | Кандыдаты іконкі дадатку | Гісторыя: іконка прынятая асобна (канон §3) |
| [icon-directions-2026-10-17](brand/outputs/icon-directions-2026-10-17/icons.html), [цёмныя экраны](brand/outputs/icon-directions-2026-10-17/dark-home.html), [светлыя экраны](brand/outputs/icon-directions-2026-10-17/anime-ink-home.html), [апісанне](brand/outputs/icon-directions-2026-10-17/README.md) | Шэсць набораў іконак, цёмныя і светлыя галоўныя экраны | Чарнавікі, не зацверджаныя (пазнака заснавальніка 20.10) |
| [2026-10-17-style-exploration](brand/outputs/2026-10-17-style-exploration/style-board-01.png), [апісанне](brand/outputs/2026-10-17-style-exploration/README.md) | Агульная дошка стылю 01 | Эскіз; паіменныя высновы чакаюць ([#44](https://github.com/kudy-vk/KUDY/issues/44)) |
| [brand-splash-directions-2026-10-19](brand/outputs/brand-splash-directions-2026-10-19/all-ten.png), [апісанне](brand/outputs/brand-splash-directions-2026-10-19/README.md) | Дзесяць напрамкаў уваходу | Гіпотэзы; выбар аднаго з дзесяці не запісаны, прыняты ўваход — застаўка з анімацыяй |
| [brand-entry-2026-10-19](brand/outputs/brand-entry-2026-10-19/entry-pair.png), [апісанне](brand/outputs/brand-entry-2026-10-19/README.md) | Пара экранаў уваходу | Гісторыя: заменена дзесяццю напрамкамі |
| [app-entry-2026-10-19](brand/outputs/app-entry-2026-10-19/entry-pair.png), [варыянты](brand/outputs/app-entry-2026-10-19/entry-options.png), [апісанне](brand/outputs/app-entry-2026-10-19/README.md) | Гарадскія напрамкі заставы | Гісторыя: адхілена |
| [mobile-welcome-2026-10-19](brand/outputs/mobile-welcome-2026-10-19/all-eight.png), [апісанне](brand/outputs/mobile-welcome-2026-10-19/README.md) | Восем сцэн-ілюстрацый для гіда | Параўнанне ілюстрацый; выбар не запісаны |

Па-за `docs/design/` ёсць прататыпы ў папцы `spikes/`:

| Прататып | Што ўнутры | Статус |
|---|---|---|
| [spikes/G06.08-prototype](../../spikes/G06.08-prototype/prototype/index.html) | Клікабельны прататып сцэнарыяў прагулкі, падбору і водгукаў; з яго ўзятыя назвы ў [схемах экранаў](screens-and-transitions.md). Перад праглядам падбору трэба выканаць `npm run prepare` у папцы прататыпа: файл з данымі не захоўваецца ў рэпазіторыі | Гісторыя: крыніца назваў і станаў, не выгляду |
| [spikes/MAP-07-tap-drag](../../spikes/MAP-07-tap-drag/index.html) | Націск і перацягванне частак меню на простых фігурах | Працоўны прататып для [#84](https://github.com/kudy-vk/KUDY/issues/84) |
| [spikes/2026-09-29-style-showcase.html](../../spikes/2026-09-29-style-showcase.html) | Ранняя прэзентацыя стылю | Гісторыя |

## 5. Разыходжанні

Месцы, дзе матэрыялы супярэчаць адно аднаму або запіс адстаў ад рашэння.

1. **Вердыкты 2026-11-02 няма ў рэестры.** Рашэнні пра галоўны экран ([#42](https://github.com/kudy-vk/KUDY/issues/42)) і пра іконкі ([#39](https://github.com/kudy-vk/KUDY/issues/39)) запісаныя толькі ў issues, у [рэестры рашэнняў](brand/decisions.md) іх няма.
2. **Уваход апісаны па-старому.** Канон §3 і [схемы экранаў](screens-and-transitions.md) кажуць, што пасля заставы адкрываецца Explore. У дадатку пасля заставы адкрываецца меню.
3. **Explore і KUDY без уваходу з меню.** Меню вядзе ў «Побач», «Гіды» і «Чым заняцца». Explore адкрываецца толькі са старонкі памылкі, KUDY — з Explore і з прэв'ю гіда.
4. **Радок B05 у рэестры адстаў.** Ён называе форму іконкі і месца кампаса адкрытымі; іконка дадатку прынятая, кампаса ў першым рэлізе няма.
5. **Знак кампаса ў меню.** Часткі «Чым заняцца» і `kudy` у кодзе маюць аднолькавы знак `compass`. Трэба вырашыць, ці не супярэчыць гэта вердыкту «кампаса няма» і ці могуць дзве часткі мець адзін знак.
6. **Раскладка банера змянілася.** 2026-11-02 была выбраная раскладка «банер і футэр ад ніза экрана»; M1 ставіць банер адразу пад часткамі карты. Дошка ADS-01, [#106](https://github.com/kudy-vk/KUDY/issues/106) і [#97](https://github.com/kudy-vk/KUDY/issues/97) апісваюць ранейшую раскладку.
7. **Макеты «Гіды» і Run зробленыя асобна.** Макет Run бярэ іконкі Lucide з сеткі, макет «Гіды» нясе ўсё ў сабе. Шапка, картка, фота і зона банера паміж імі не звераныя. Вырашана ў макетах: [фінальныя макеты](production/README.md) абодвух экранаў збіраюцца з адной асновы.
8. **Шэсць набораў іконак супраць аднаго ў кодзе.** Чарнавыя наборы 17.10 не выбраныя; дадатак малюе Lucide.
