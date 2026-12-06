# #482 — Shared catalog board controls

*2026-12-06T15:34:39Z by Showboat 0.6.1*
<!-- showboat-id: 7bf9b01c-a93d-41e0-bfdb-5d31e2090126 -->

A fresh browser context restores the shared device, locale and text scale in both themes on two registered production boards. The system Chromium is used only when Playwright's pinned executable is unavailable.

```bash
node --input-type=module -e 'import assert from "node:assert/strict"; import fs from "node:fs"; import { chromium } from "playwright"; import { serve } from "./test/browser-page.mjs"; import { parseCatalog, fragmentOf } from "./docs/design/catalog-data.mjs"; const server = await serve(); let browser; try { const executablePath = fs.existsSync(chromium.executablePath()) ? chromium.executablePath() : "/usr/bin/chromium"; browser = await chromium.launch({executablePath}); const pairs = parseCatalog(fs.readFileSync("docs/design/catalog.md","utf8")).flatMap(section => section.items.map(item => ({section,item}))); for (const name of ["Налады","Гіды"]) { const {section,item} = pairs.find(p => p.item.title === name); const page = await browser.newPage(); await page.goto("http://127.0.0.1:" + server.address().port + "/docs/design/catalog.html#" + fragmentOf(section.title + "/" + item.title,item.views[0].href,{device:"320x640",locale:"en",scale:1.5})); await page.waitForFunction(() => {const nodes = [...(document.querySelector("#stage iframe")?.contentDocument?.querySelectorAll(".phone") ?? [])]; return nodes.length === 2 && nodes.every(n => n.lang === "en" && n.style.getPropertyValue("--w") === "320px" && n.style.getPropertyValue("--h") === "640px" && Number(n.style.getPropertyValue("--fs")) === 1.5)}); assert.equal(await page.frameLocator("#stage iframe").locator("#locale").inputValue(),"en"); console.log(name + ": both themes restored 320x640 / en / 1.5"); await page.close(); } } finally { await browser?.close(); server.close(); }'
```

```output
Налады: both themes restored 320x640 / en / 1.5
Гіды: both themes restored 320x640 / en / 1.5
```
