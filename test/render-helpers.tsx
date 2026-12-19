// G06.01.b (issue #314) — shared render-test helpers: the fetch mock over
// fixture texts, the digest adapter and the services-provider layout. One
// copy for the app suites — sibling variants are jscpd clones
// (implementation-rules 3, 8).
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { expect, jest } from "@jest/globals";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import type { TestInstance } from "test-renderer";

import { defaultEngineConfig } from "../core/engine/reducer";
import type { DiscoveryIndexV1, PlacePlacement } from "../core/discovery/selectDiscovery";
import { ServicesContext } from "../app/_layout";
import Explore from "../app/(tabs)/explore";
import AboutCity from "../app/city/[id]/about";
import Collection from "../app/collection/[id]";
import Discovery from "../app/discovery";
import Feedback from "../app/feedback";
import NotFound from "../app/+not-found";
import Guides from "../app/city/[id]/guides";
import Map from "../app/map";
import My from "../app/(tabs)/my";
import PlaceDetail from "../app/place/[id]";
import RoutePreview from "../app/route/[id]";
import Run from "../app/run/[id]";
import { createServices } from "../controllers/createServices";
import type { Services } from "../controllers/createServices";
import type { RunSessionPorts } from "../controllers/run/runSurfaceController";
import type { Tier } from "../services/contentRepo/types";
import { AudioService } from "../services/audio/service";
import { FakeAudioPlayerPort } from "../services/audio/fake-port";
import { createAccessPort } from "../services/download/access";
import { FakeLocationOsPort } from "../services/location/fake-port";
import { LocationService } from "../services/location/service";

export const FIXTURES = join(dirname(__filename), "..", "fixtures", "discovery-contract");

export function fixtureText(name: string): string {
  return readFileSync(join(FIXTURES, name), "utf8");
}

// The real published catalog pair over the committed fixtures (the pointer's
// pin covers index-valid.json), served to suites that need a ready catalog
// — one copy; sibling maps are jscpd clones (implementation-rules 3, 8).
export const CATALOG_POINTER = "discovery/city-a/r-2026-09-14-1/index.json";
export const CATALOG_FIXTURES: Record<string, string> = {
  "catalog.json": fixtureText("catalog-with-discovery.json"),
  [CATALOG_POINTER]: fixtureText("index-valid.json"),
  "bundle/guide-route-a1/1/route.json": fixtureText("route-guide-route-a1.json"),
  "bundle/guide-route-b1/3/route.json": fixtureText("route-guide-route-b1.json"),
};

export const sha256 = async (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

// Test-only publication: the real readers still verify the original-format pointer.
export function catalogWithPlacePlacements(placement: (offerId: string) => PlacePlacement | undefined) {
  const index = JSON.parse(CATALOG_FIXTURES[CATALOG_POINTER]) as DiscoveryIndexV1;
  for (const offer of index.offers) {
    if (offer.ref.kind !== "place") continue;
    const value = placement(offer.offer_id);
    if (value !== undefined) offer.placement = value;
  }
  const indexText = JSON.stringify(index);
  const bytes = new TextEncoder().encode(indexText);
  const catalog = JSON.parse(CATALOG_FIXTURES["catalog.json"]) as { discovery_index: { bytes: number; sha256: string } };
  catalog.discovery_index.bytes = bytes.byteLength;
  catalog.discovery_index.sha256 = createHash("sha256").update(bytes).digest("hex");
  return { ...CATALOG_FIXTURES, "catalog.json": JSON.stringify(catalog), [CATALOG_POINTER]: indexText };
}

export const NEARBY_CATALOG_FIXTURES = catalogWithPlacePlacements(() => "nearby");
export const SPLIT_CATALOG_FIXTURES = catalogWithPlacePlacements((id) =>
  id === "offer-a1-place" ? "discovery" : id === "offer-c1-place" ? "nearby" : undefined,
);

export function serve(paths: Record<string, string>) {
  return jest.spyOn(global, "fetch").mockImplementation(async (input: unknown) => {
    const url = String(input);
    const hit = Object.entries(paths).find(([rel]) => url.endsWith(rel));
    if (!hit) return { ok: false, status: 404, text: async () => "no" } as unknown as Response;
    return { ok: true, status: 200, text: async () => hit[1] } as unknown as Response;
  });
}

export function layoutWith(services: Services) {
  // The test layout mirrors app/_layout.tsx: the provider around the Stack
  // navigator with the native header off (UX 02 — screens-and-transitions.md, Агульныя правілы пераходаў; expo-router
  // reads the routes from context, children are not rendered explicitly),
  // and the root status bar pinned to dark content (docs/design/dark-theme.md — Статус-бар) — copied
  // verbatim from there, the guard for the real file is app/status-bar.test.tsx.
  return function TestLayout() {
    return (
      <ServicesContext.Provider value={services}>
        {/* docs/design/dark-theme.md — Статус-бар: one dark-content config at the navigation root. */}
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }} />
      </ServicesContext.Provider>
    );
  };
}

// The flattened style of a rendered element: the screens merge their frame
// styles into arrays (inset + base spacing), the guards read the effective
// value (UX 02 — screens-and-transitions.md, Агульныя правілы пераходаў). Deep-flat: surfaces hand the shared pressable
// composed arrays and the wrapper appends its own layers (G06.10.d), so one
// level is not always enough — React Native paints the fully merged picture.
export function flatStyle(element: { props: { style?: unknown } }): Record<string, unknown> {
  const style = [element.props.style]
    .flat(Infinity)
    .filter((part) => part !== null && part !== undefined && typeof part === "object");
  return Object.assign({}, ...style) as Record<string, unknown>;
}

// UX 02 (screens-and-transitions.md — Агульныя правілы пераходаў) — the full route tree for the navigation-frame guards
// (back navigation, safe-area): the real screen components under the
// mirrored layout, the honest no-ports services. One copy for the frame
// suites — sibling route maps are jscpd clones (implementation-rules 3).
export function frameRoutes() {
  return {
    "_layout": layoutWith(createServices({})),
    "(tabs)/explore": Explore,
    "(tabs)/my": My,
    "city/[id]/about": AboutCity,
    "city/[id]/guides": Guides,
    "collection/[id]": Collection,
    "discovery": Discovery,
    "feedback": Feedback,
    "route/[id]": RoutePreview,
    "place/[id]": PlaceDetail,
    "run/[id]": Run,
    "map": Map,
    "+not-found": NotFound,
  };
}

// The walk's ports (G06.02 render suites, reused by G07.01's Nearby suite):
// real services over fake OS ports; the durable row is an in-memory fake —
// the node suite covers the real services/db path. The same LocationService
// instance goes to createServices({ location }) — the one owner the app has
// (G07.01 criterion 4). The OS permission the service reads at construction
// — a test wanting a denied start passes it here, before the service exists.
// Session-store and recovery overrides carry the recovery/panel scenarios
// (G06.03); the defaults stay the in-memory happy path.
export function makeRunSession(options?: {
  permission?: 'granted' | 'denied' | 'undetermined';
  sessionStore?: RunSessionPorts['sessionStore'];
  recovery?: RunSessionPorts['recovery'];
  readiness?: RunSessionPorts['readiness'];
}): {
  session: RunSessionPorts;
  locationPort: FakeLocationOsPort;
  audioPort: FakeAudioPlayerPort;
  location: LocationService;
  advance: (ms: number) => void;
} {
  const locationPort = new FakeLocationOsPort();
  if (options?.permission) locationPort.permissionState = options.permission;
  const audioPort = new FakeAudioPlayerPort();
  const granted: Tier[] = ['base'];
  let now = 0;
  const location = new LocationService({
    port: locationPort,
    clock: { now: () => now, schedule: () => () => {} },
    permissions: { foreground: 'fg', background: 'bg' },
  });
  const session: RunSessionPorts = {
    location,
    audio: new AudioService({ createPort: () => audioPort }),
    clock: { now: () => now },
    engineConfig: defaultEngineConfig,
    pipelineConfig: { dwellMs: 0 },
    sessionStore:
      options?.sessionStore ?? {
        start: () => ({ ok: true }),
        // G06.04: the confirmed switch needs a live row to switch away from
        // — the plain render world honestly refuses here.
        startSwitch: () => ({ ok: false as const, reason: 'no-live-session' as const }),
        checkpoint: () => {},
        pause: () => {},
        resume: () => {},
        finish: () => {},
      },
    readiness:
      options?.readiness ?? {
        evaluate: async () => ({ status: 'ready', routeId: 'route-map', version: '1', tier: 'base', tierAvailable: granted }),
      },
    // G06.04 made the port route-aware: the route id comes first, the tier
    // second — the helper serves the render fixture's own route.
    packageStops: { stopsOfLayer: async (_routeId, tier) => (tier === 'base' ? ['stop-1', 'stop-2'] : tier === 'extended' ? ['stop-3'] : []) },
    access: createAccessPort(),
    wakelock: { acquire: () => {}, release: () => {} },
    recovery: options?.recovery ?? { read: async () => null },
    newSessionId: () => 'walk-render',
    grantedTiers: () => granted,
  };
  return { session, locationPort, audioPort, location, advance: (ms: number) => (now = ms) };
}

// RNTL 14 removed the UNSAFE_* instance queries — the shared replacements
// run the same contracts (getBy throws on !=1, query returns null/[],
// getByProps matches a props subset) over a search root: the render
// result's root TestInstance or any subtree instance (the `within(...)`
// receiver). One copy — sibling variants are jscpd clones
// (implementation-rules 3, 8).
type Screenish = { root: TestInstance | null };
type SearchRoot = TestInstance | Screenish;

function searchRootOf(screen: SearchRoot): TestInstance | null {
  return "queryAll" in screen ? screen : screen.root;
}

function allByType(screen: SearchRoot, type: unknown): TestInstance[] {
  const root = searchRootOf(screen);
  return root ? root.queryAll((instance) => instance.type === type, { includeSelf: true }) : [];
}

// The a11y-invisible contract of a decorative layer: RNTL 14's shared
// config lifts the hidden-element default (test/rntl-configure.js), so the
// "never in the accessibility tree" pin reads the element's own a11y-hidden
// props instead of the old hidden-by-default negative query. One copy —
// sibling blocks are jscpd clones (implementation-rules 3, 8).
export function expectA11yHidden(element: { props: { accessible?: boolean; accessibilityElementsHidden?: boolean; importantForAccessibility?: string } }): void {
  expect(element.props.importantForAccessibility).toBe("no-hide-descendants");
  expect(element.props.accessibilityElementsHidden).toBe(true);
  expect(element.props.accessible).toBe(false);
}

export function getByType(screen: SearchRoot, type: unknown): TestInstance {
  const hits = allByType(screen, type);
  if (hits.length !== 1) throw new Error(`getByType: expected exactly one instance, found ${hits.length}`);
  return hits[0];
}

export function getAllByType(screen: SearchRoot, type: unknown): TestInstance[] {
  return allByType(screen, type);
}

// Every rendered node of one react-native-svg type under a root (the jest
// host names them RNSVGPath, RNSVGEllipse…); an absent root has none.
export function svgNodes(root: unknown, type: unknown = "RNSVGPath"): TestInstance[] {
  return root == null ? [] : getAllByType(root as SearchRoot, type);
}

export function queryAllByType(screen: SearchRoot, type: unknown): TestInstance[] {
  return allByType(screen, type);
}

export function queryByType(screen: SearchRoot, type: unknown): TestInstance | null {
  return allByType(screen, type)[0] ?? null;
}

export function getByProps(screen: SearchRoot, props: Record<string, unknown>): TestInstance {
  const entries = Object.entries(props);
  const root = searchRootOf(screen);
  const hits = root ? root.queryAll((instance) =>
    entries.every(([key, value]) => instance.props[key] === value), { includeSelf: true }) : [];
  if (hits.length !== 1) throw new Error(`getByProps: expected exactly one instance, found ${hits.length}`);
  return hits[0];
}
