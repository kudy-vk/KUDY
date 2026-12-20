# Карткі аэрапорта: самалёт, стрэлка і горад — Showboat-доказ (issue #470)

*2026-11-29T06:55:57Z by Showboat 0.6.1*
<!-- showboat-id: 1c30c9ce-c8f0-449e-9e78-0610fac04a78 -->

## Аўдыт перад даказам (§19)

Крыніца — GitHub main на мерж-каміце змены: 58a44d4c (PR #462, «адлюстроўваць
самалёт, стрэлку і горад у картках аэрапорта»). Знаходка voka #470: змена
аднаўляе бачную паводзіну на Android, але Showboat-доказа не мела; Design-QA
рэпарт рэгіструе, што Showboat не запускаўся.

- **ALREADY DONE** — сама змена: components/about-city-direction.tsx на main
  з юніт-сюітай components/about-city-direction.test.tsx (сюіта кампанента
  мае адзін тэст — групы SVG, матрыцы самалёта/горада, шлях стрэлкі, перакл).
- **MISSING** — выканаўчы дэма-дакумент у docs/demos/ з рэальным вывадам і
  верыфікаваным `uvx showboat==0.6.1 verify` на фінальным head.
- **UNVERIFIED** — прыёмка на фізічнай прыладзе (Realme 12 Pro): па ўмове
  «Done when 3» знаходкі адсочваецца асобна ў issue #515 і тут не аб'яўляецца; jest і
  Showboat не паведамляюцца як здымак Realme 12 Pro.

Доказ — дэтэрмінаваныя каманды над сюітай кампанента: рэндэр абедзвюх
картак («З аэрапорта» / «У аэрапорт») з пазіцыйнымі групамі, шляхом стрэлкі,
матрыцамі і пераключэннем сэгмента. Каманды запускаюцца з кораня рэпы.

```bash
cd C:/Users/kamyl/vokProjects/KUDY.app && git log --oneline -1 58a44d4c && npx jest components/about-city-direction.test.tsx 2>&1 | grep -E '^(Tests|Test Suites):'
```

```output
58a44d4c fix: адлюстроўваць самалёт, стрэлку і горад у картках аэрапорта (#462)
Test Suites: 1 passed, 1 total
Tests:       1 passed, 1 total
```

## Вердыкт доказу

- Команда → вывад: `npx jest components/about-city-direction.test.tsx` —
  сюіта зялёная на фінальным head гэтай галіны; змена 58a44d4c ідэнтыфікаваная
  ў git-логу (блок вышэй). Перазапуск дэтэрмінаваны: тэст пінуе дакладныя
  матрыцы, шлях стрэлкі і пераключэнне сэгмента — адкат змены #462
  пераварочвае пін і робіць доказ чырвоным.
- `uvx showboat==0.6.1 verify docs/demos/2026-11-29-airport-direction.md` —
  exit 0 на фінальным head (запісана ў PR-эвідэнцыі).
- **NOT-VERIFIED** (па «Done when 3» знаходкі, адсочваецца асобна ў issue #515):
  фізічная прылада Realme 12 Pro і візуальны базавы здымак; jest і Showboat
  не паведамляюцца як здымак з Realme 12 Pro.

