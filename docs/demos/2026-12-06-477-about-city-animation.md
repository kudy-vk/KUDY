# Анімацыя карты «Пра горад» пры выбары раёна (#477)

*2026-12-06T14:41:50Z by Showboat 0.6.1*
<!-- showboat-id: 4ba83721-7c44-447a-baea-3064767f4c6c -->

Праверка выпраўлення з PR #476: пасля выбару раёна ў спісе пачатковы кадр захоўвае стан карты, прамежкавы і апошні кадры паслядоўна павялічваюць маштаб, іх пераўтварэнні маюць канечныя значэнні, а пасля завяршэння кадр не змяняецца. Тэст выкарыстоўвае кіраваныя меткі часу requestAnimationFrame; выгляд на фізічнай прыладзе не правяраецца.

```powershell
$testName = 'a list pick flies the measured map using relative animation-frame timestamps'
$json = node node_modules/jest/bin/jest.js --config jest.config.js --runInBand --silent --runTestsByPath components/about-city-map.test.tsx --testNamePattern "^$testName$" --json 2>$null
if ($LASTEXITCODE -ne 0) { throw 'Focused Jest run failed' }
$result = ($json -join "`n") | ConvertFrom-Json
$match = @($result.testResults | ForEach-Object { $_.assertionResults } | Where-Object { $_.title -eq $testName })
if ($match.Count -ne 1 -or $match[0].status -ne 'passed' -or $result.numPassedTests -ne 1) { throw 'Expected exactly one passing animation test' }
[Console]::Write(('{0}: {1}{2}' -f $match[0].status, $match[0].title, [char]10))
```

```output
passed: a list pick flies the measured map using relative animation-frame timestamps
```
