# Android smoke: пошук пераключальніка падказак гідаў

*2026-12-07T21:34:16Z by Showboat 0.6.1*
<!-- showboat-id: 3419c7b9-7f32-43d1-b531-b70cfaf6f653 -->

Рэгрэсійны тэст выклікае тую ж праверку, што і smoke-сцэнар map-menu. Сінтэтычныя UI-дампы правяраюць дзве геаметрыі: пераключальнік ніжэй бачнай вобласці і пераключальнік, які ўжо бачны. У першым выпадку тэст патрабуе свайп у межах scroll-my, у другім — адсутнасць свайпу. Гэта праверка Node, не фізічная Android-прыёмка.

```bash
NODE_NO_WARNINGS=1 node --test --test-reporter=dot --test-name-pattern='map-menu smoke finds' tools/e2e-android/wiring.test.mjs
```

```output
..
```
