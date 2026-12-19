import { test } from "node:test";
import assert from "node:assert/strict";
import { cp, mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { selectDiscovery, type DiscoveryIndexV1 } from "../../core/discovery/selectDiscovery.ts";
import { loadDiscoveryIndex } from "../../services/contentRepo/discoveryIndex.ts";
import { loadNearby } from "../../services/catalog/catalogService.ts";
import { memorySnapshot, mutableLoader, sha256 } from "./fixture.ts";
import { buildBundle } from "../../tools/build-bundle/build-bundle.mjs";
import { validateDiscoveryIndex, validatePackage } from "../../tools/validate/validate-package.mjs";

const path = "discovery/demo-city/r-demo-1/index.json";
const highGate = "offer-place-gdansk-highgate";
const outing = "offer-place-1";

function publication(indexJson: string) {
  const bytes = Buffer.from(indexJson);
  return {
    "catalog.json": JSON.stringify({
      catalog_schema_version: 1,
      generated_at: "2026-12-11T00:00:00Z",
      routes: [],
      discovery_index: {
        schema_version: 1, revision: "r-demo-1", path,
        bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex"),
      },
    }),
    [path]: indexJson,
  };
}

function discoveryIds(index: DiscoveryIndexV1, max_minutes?: number) {
  const result = selectDiscovery(index, {
    city_id: "demo-city", content_locale: "be", theme_ids: [],
    ...(max_minutes === undefined ? {} : { max_minutes }),
  });
  return [...result.exact, ...result.alternatives].map((offer) => offer.offer_id);
}

test("#618: build, validate and read one city index for both surfaces", async () => {
  const root = await mkdtemp(join(tmpdir(), "kudy-placement-"));
  const author = join(root, "author");
  try {
    await cp("fixtures/content/demo-route", author, { recursive: true });
    const discoveryFile = join(author, "discovery.json");
    const discovery = JSON.parse(await readFile(discoveryFile, "utf8"));
    const city = JSON.parse(await readFile("content/discovery/discovery.json", "utf8"));
    const placesFile = join(author, "places.json");
    const places = JSON.parse(await readFile(placesFile, "utf8"));
    const cityPlaces = JSON.parse(await readFile("content/discovery/places.json", "utf8"));
    for (const id of ["place_gdansk_highgate", "place_gdansk_franciscan"]) {
      const offer = city.offers.find((entry: { ref: { place_id?: string } }) => entry.ref.place_id === id);
      discovery.offers.push({ ...offer, city_id: "demo-city", themes: [],
        ...(id === "place_gdansk_highgate" ? { placement: "discovery" } : {}) });
      places.push(cityPlaces.find((entry: { id: string }) => entry.id === id));
      await mkdir(join(author, "places", id), { recursive: true });
      await cp(join("content/discovery/places", id, "public.json"), join(author, "places", id, "public.json"));
    }
    const trip = discovery.offers.find((offer: { offer_id: string }) => offer.offer_id === outing);
    trip.placement = "nearby";
    await writeFile(placesFile, JSON.stringify(places));
    await writeFile(discoveryFile, JSON.stringify(discovery));
    const validation = validatePackage(author);
    assert.ok(validation.ok, JSON.stringify(validation.errors));
    const out = join(root, "out");
    await buildBundle({ inDir: author, outDir: out });
    const text = await readFile(join(out, "public", path), "utf8");
    const built = JSON.parse(text) as DiscoveryIndexV1;
    assert.ok(validateDiscoveryIndex(built).ok);
    assert.equal(built.offers.find((o) => o.offer_id === highGate)?.placement, "discovery");
    assert.equal(built.offers.find((o) => o.offer_id === outing)?.placement, "nearby");
    const box = mutableLoader(publication(text));
    const snapshot = memorySnapshot();
    const deps = { loader: box.loader, sha256, snapshot };
    const nearbyDeps = { loader: box.loader, sha256 };
    const opts = { localePreference: ["be"] };
    const state = await loadDiscoveryIndex(deps);
    assert.equal(state.kind, "ready");
    if (state.kind !== "ready") return;
    for (const limit of [undefined, 1]) {
      const ids = discoveryIds(state.index, limit);
      assert.ok(ids.includes(highGate));
      assert.ok(ids.includes("offer-place-gdansk-franciscan"));
      assert.ok(ids.includes("offer-guide-demo"));
      assert.ok(ids.includes("offer-collection-demo"));
      assert.ok(!ids.includes(outing));
    }
    const nearby = await loadNearby(nearbyDeps, opts, null);
    assert.equal(nearby.kind, "ready");
    if (nearby.kind !== "ready") return;
    const ids = nearby.offers.map((offer) => offer.offer_id);
    assert.ok(ids.includes(outing));
    assert.ok(ids.includes("offer-guide-demo"));
    assert.ok(!ids.includes(highGate));
    assert.ok(!ids.includes("offer-place-gdansk-franciscan"));
    const detail = await loadNearby(nearbyDeps, opts, null, "place-detail");
    assert.equal(detail.kind, "ready");
    if (detail.kind === "ready") assert.ok(detail.offers.some((offer) => offer.offer_id === highGate));

    // Invalid explicit values cannot fall back to the legacy default.
    const malformed = JSON.parse(text);
    malformed.offers.find((o: { offer_id: string }) => o.offer_id === outing).placement = "unknown";
    assert.equal(validateDiscoveryIndex(malformed).ok, false);
    box.setFiles(publication(JSON.stringify(malformed)));
    const stale = await loadDiscoveryIndex(deps);
    assert.equal(stale.kind, "ready");
    if (stale.kind === "ready") assert.equal(stale.stale, true);
    assert.equal((await loadDiscoveryIndex({ ...deps, snapshot: memorySnapshot() })).kind, "unavailable");
    const rejected = await loadNearby(nearbyDeps, opts, null);
    if (rejected.kind === "ready") assert.ok(!rejected.offers.some((offer) => offer.offer_id === outing));
    const rejectedDetail = await loadNearby(nearbyDeps, opts, null, "place-detail");
    assert.equal(rejectedDetail.kind, "ready");
    if (rejectedDetail.kind === "ready") {
      assert.ok(rejectedDetail.offers.some((offer) => offer.offer_id === highGate));
      assert.ok(!rejectedDetail.offers.some((offer) => offer.offer_id === outing));
    }

    for (const invalid of ["unknown", null]) {
      trip.placement = invalid;
      await writeFile(discoveryFile, JSON.stringify(discovery));
      assert.equal(validatePackage(author).ok, false);
      await assert.rejects(buildBundle({ inDir: author, outDir: join(root, "bad") }), /invalid-placement/);
    }
    trip.placement = "nearby";
    discovery.offers[0].placement = "nearby";
    await writeFile(discoveryFile, JSON.stringify(discovery));
    assert.equal(validatePackage(author).ok, false);
    await assert.rejects(buildBundle({ inDir: author, outDir: join(root, "bad-guide") }), /invalid-placement/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
