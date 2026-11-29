# Settings icon design options

*2026-11-29T01:57:10Z by Showboat 0.6.1*
<!-- showboat-id: 4385d4d0-d7bf-48ce-b760-534d4d8df370 -->

Three transparent atlas-style candidates are registered in the canonical design catalog. The preview places each option in the Settings tile ribbon; the accepted baseline remains available without an icon. The owner selected option A in [issue 523](https://github.com/kudy-vk/KUDY/issues/523#issuecomment-7249331471); app integration is tracked separately in [issue 537](https://github.com/kudy-vk/KUDY/issues/537).

```bash
node tools/design/image-check.mjs docs/design/brand/outputs/settings-icon-523/gear.png docs/design/brand/outputs/settings-icon-523/compass-gear.png docs/design/brand/outputs/settings-icon-523/setting-wheel.png --provenance docs/design/brand/outputs/settings-icon-523/provenance.json
```

```output
PASS docs/design/brand/outputs/settings-icon-523/gear.png: PNG 1254x1254, alpha: yes, 1221739 bytes, sha256 74342fd4aff32ea04a9401b8d538a36f1bef387b2d8a319d51300f5419ea42c5, status: draft (not accepted — the owner decision link is pending)
PASS docs/design/brand/outputs/settings-icon-523/compass-gear.png: PNG 1254x1254, alpha: yes, 1206243 bytes, sha256 8a9784da15b7b26516bedb2fb3c6500c0de9dd2beca6f3216cef58ba611aace9, status: draft (not accepted — the owner decision link is pending)
PASS docs/design/brand/outputs/settings-icon-523/setting-wheel.png: PNG 1254x1254, alpha: yes, 1373396 bytes, sha256 9c3537da740ed9a1ef6ab0f0932be32fd4c4ec1e9ee9b897e7cd9a949e4cb324, status: draft (not accepted — the owner decision link is pending)
```

The selected candidate has a separate accepted provenance record so the other two options remain drafts:

```bash
node tools/design/image-check.mjs docs/design/brand/outputs/settings-icon-523/gear.png --provenance docs/design/brand/outputs/settings-icon-523/owner-selection.json
```

```output
PASS docs/design/brand/outputs/settings-icon-523/gear.png: PNG 1254x1254, alpha: yes, 1221739 bytes, sha256 74342fd4aff32ea04a9401b8d538a36f1bef387b2d8a319d51300f5419ea42c5, status: accepted (decision: https://github.com/kudy-vk/KUDY/issues/523#issuecomment-7249331471)
```

```bash {image}
![Option A — classic gear](docs/design/brand/outputs/settings-icon-523/gear.png)
```

![Option A — classic gear](74174195-2026-11-29.png)

```bash {image}
![Option B — compass gear](docs/design/brand/outputs/settings-icon-523/compass-gear.png)
```

![Option B — compass gear](4f3c9dd3-2026-11-29.png)

```bash {image}
![Option C — engraved setting wheel](docs/design/brand/outputs/settings-icon-523/setting-wheel.png)
```

![Option C — engraved setting wheel](16537463-2026-11-29.png)
