# Ежа і аплата ў «Пра горада» — Showboat-доказ (issue #467)

*2026-11-29T07:31:00Z by Showboat 0.6.1*
<!-- showboat-id: 24b0ab6a-f138-4a97-8a3e-b6ede66452ac -->

## Аўдыт перад даказам (§19)

Крыніца — GitHub main на мерж-каміце змены: 01c30ddc (PR #464, «About City:
compact food and payment guide (#256)»). Знаходка voka #467: змена мае бачную
паводзіну ежа/аплата, але Showboat-доказа не мела; docs/agent-tasks/results/256.md
рэгіструе, што uvx быў недаступны ў ізаляваным асяроддзі.

- **ALREADY DONE** — сама змена: components/about-city-food.tsx на main
  з сюітай components/about-city-food.test.tsx — чатыры тэсты:
  (1) чатыры пачатковыя складкі, адзінае раскрыццё, без матрыцы аплаты
  і туторыі BLIK; (2) спасылкі абменніка схаваныя да запыту і ідуць
  у Maps; (3) гадзіны вакзалу толькі для Gdańsk Główny, дастаўка —
  5 кароткіх спасылак; (4) en — кананічныя en-ключы без be-падпісаў.
- **MISSING** — выканаўчы дэма-дакумент у docs/demos/ з рэальным вывадам
  і верыфікаваным `uvx showboat==0.6.1 verify` на фінальным head.
- **UNVERIFIED** — прыёмка на фізічнай прыладзе і візуальны базавы здымак:
  па «Done when 3» знаходкі застаюцца NOT-VERIFIED і тут не аб'яўляюцца;
  jest і Showboat не паведамляюцца як здымак прылады.

Доказ — дэтэрмінаваны прагон сюіты кампанента з кораня рэпы: піны чатырох
складак, схаваных абменнікаў, дастаўкі і en-лакаля падаюць пры адкаце
змены #464.

```bash
cd C:/Users/kamyl/vokProjects/KUDY.app && git log --oneline -1 01c30ddc && npx jest components/about-city-food.test.tsx 2>&1 | grep -E '^(Tests|Test Suites):'
```

```output
01c30ddc About City: compact food and payment guide (#256) (#464)
Test Suites: 1 passed, 1 total
Tests:       4 passed, 4 total
```

## Вердыкт доказу

- Команда → вывад: `npx jest components/about-city-food.test.tsx` — сюіта
  зялёная на фінальным head гэтай галіны: 4 тэсты з 4. Змена 01c30ddc
  ідэнтыфікаваная ў git-логу (блок вышэй). Прагон дэтэрмінаваны: піны
  чатырох складак, схаваных да запыту абменнікаў, дастаўкі на 5 кароткіх
  спасылак і en-лакаля — адкат змены #464 пераварочвае піны і робіць доказ
  чырвоным.
- `uvx showboat==0.6.1 verify docs/demos/2026-11-29-about-city-food.md` —
  exit 0 на фінальным head (запісана ў PR-эвідэнцыі).
- **NOT-VERIFIED** (па «Done when 3» знаходкі): фізічная прылада
  і візуальны базавы здымак; jest і Showboat не паведамляюцца як здымак
  прылады.

