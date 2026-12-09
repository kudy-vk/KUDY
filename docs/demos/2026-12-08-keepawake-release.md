# Wakelock: вызваленне пры знішчанай Android Activity

*2026-12-08T02:11:40Z by Showboat 0.6.1*
<!-- showboat-id: e263b8b9-0745-438a-aea3-ebbc11a0d3bb -->

Рэгрэсія: натыўны deactivate адхіляе Promise з ERR_MISSING_ACTIVITY; адаптар павінен апрацаваць адхіленне без непералоўленай памылкі і паведамляць пра іншыя збоі. Гэта лакальны тэст адаптара, не фізічная прыёмка.

```bash
NODE_NO_WARNINGS=1 node --test --test-reporter=dot services/device-wakelock.test.ts
```

```output
....
```
