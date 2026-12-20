# #214 — Адзіная шапка ўнутраных экранаў

*2026-12-06T22:16:59Z by Showboat 0.6.1*
<!-- showboat-id: 37e6996e-39d0-4095-be0e-5a61bc9d85d5 -->

Рэгрэсійная праверка выкарыстоўвае сапраўдныя маршруты React Native з тэставымі партамі. Правяраюцца іконкі, зоны націску, поўныя даступныя подпісы, пераход у канкрэтны Run і захаванне панэлі ды аўдыё. Гэта не здымак з прылады.

```bash
set -o pipefail; node node_modules/jest/bin/jest.js --config jest.config.js --runInBand --silent --runTestsByPath app/back-navigation.test.tsx app/run.test.tsx -t '#214|G06.04 NAV7|the .* screen hosts exactly one accessible back' --json 2>/dev/null | node -e 'let s="";process.stdin.on("data",c=>s+=c);process.stdin.on("end",()=>{const r=JSON.parse(s);if(!r.success||r.numPassedTests===0)process.exit(1);console.log("Passed: "+r.numPassedTests+"; failed: "+r.numFailedTests)})'
```

```output
Passed: 20; failed: 0
```
