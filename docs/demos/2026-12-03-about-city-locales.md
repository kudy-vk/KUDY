# Мовы экрана «Пра горад»

*2026-12-03T09:05:31Z by Showboat 0.6.1*
<!-- showboat-id: 07babed6-50ea-4d29-ae41-c483baa3d21c -->

Тэст правярае выбар чатырнаццаці моў у экране (дзевяць з #272 і пяць з #560) і англійскі запасны варыянт для невядомай мовы. Праверка выгляду на прыладзе выконваецца асобна.

```bash
npx jest --config jest.config.js --runInBand app/city/about-city-locales-272.test.tsx --silent > /dev/null 2>&1 && printf "Праверка моў прайшла\n"
```

```output
Праверка моў прайшла
```
