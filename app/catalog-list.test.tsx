import { afterEach, describe, expect, jest, test } from "@jest/globals";
import { renderRouter, screen } from "expo-router/testing-library";
import { act, fireEvent } from "@testing-library/react-native";
import { Dimensions, FlatList, type ScaledSize } from "react-native";

import Explore from "./(tabs)/explore";
import Guides from "./city/[id]/guides";
import RoutePreview from "./route/[id]";
import { createServices } from "../controllers/createServices";
import type { CatalogGuideCard } from "../controllers/catalog/catalogController";
import { flatStyle, layoutWith, sha256 } from "../test/render-helpers";
import { getAllByType, queryAllByType } from "../test/render-helpers";


const catalog = JSON.stringify({
  catalog_schema_version: 1,
  routes: Array.from({ length: 100 }, (_, index) => ({
    route_id: `guide-${String(index + 1).padStart(3, "0")}`,
    version: "1",
    locales: ["be"],
    layers: ["base"],
  })),
});

async function openCatalog(
  path: "/explore" | "/city/gdansk/guides",
  width: number,
  fontScale = 1,
  shouldFail: () => boolean = () => false,
) {
  jest.spyOn(Dimensions, "get").mockReturnValue({ width, height: 875, scale: 3, fontScale } as ScaledSize);
  const services = createServices({
    catalogLoader: async (relPath) => {
      if (relPath === "catalog.json") {
        if (shouldFail()) throw new Error("synthetic catalog outage");
        return catalog;
      }
      throw new Error(`missing synthetic file: ${relPath}`);
    },
    catalogSha256: sha256,
  });
  await services.catalog?.controller.getState().refresh();
  await renderRouter(
    { _layout: layoutWith(services), "(tabs)/explore": Explore, "city/[id]/guides": Guides, "route/[id]": RoutePreview },
    { initialUrl: path },
  );
  return services;
}

// RNTL 14 exposes the host-only tree — the FlatList composite is not an
// instance, so the catalog data/numColumns contracts read through the
// documented unstable-fiber bridge from the ScrollView host that carries the
// list's testID (test-renderer unstable_fiber: the one seam that still
// reaches composite props; virtualized windowing never shows all 100 rows).
function catalogList(id: string): FlatList<CatalogGuideCard> {
  const host = screen.getByTestId(id) as unknown as {
    unstable_fiber: { memoizedProps?: Record<string, unknown>; return?: { memoizedProps?: Record<string, unknown>; return?: unknown } | null } | null;
  };
  let fiber: { memoizedProps?: Record<string, unknown>; return?: unknown } | null | undefined = host.unstable_fiber;
  while (fiber) {
    const props = fiber.memoizedProps as { testID?: string; data?: readonly CatalogGuideCard[]; numColumns?: number } | null;
    // numColumns is the FlatList's own prop — the inner forwarders copy
    // testID/data but not it, so requiring it stops the walk at the real
    // FlatList fiber.
    if (props && props.testID === id && Array.isArray(props.data) && props.numColumns !== undefined) {
      // the whole memoized props set: data, numColumns, keyExtractor,
      // initialNumToRender, ListHeaderComponent — the suite pins all of them.
      return { props } as unknown as FlatList<CatalogGuideCard>;
    }
    fiber = fiber.return as typeof fiber;
  }
  throw new Error(`missing ${id}`);
}

afterEach(() => { jest.restoreAllMocks(); });

describe("G20.34 catalog scroll structure", () => {
  test.each([
    { path: "/explore", listId: "scroll-explore", source: "city" },
    { path: "/city/gdansk/guides", listId: "scroll-guides", source: "rubric" },
  ] as const)("$path keeps all 100 guides in one virtualized list", async ({ path, listId, source }) => {
    await openCatalog(path, 411);
    await screen.findByTestId("guide-card-guide-001");
    const list = catalogList(listId);
    const cards = list.props.data as readonly CatalogGuideCard[];
    expect(cards).toHaveLength(100);
    expect(cards.map((card) => card.routeId)).toEqual(
      Array.from({ length: 100 }, (_, index) => `guide-${String(index + 1).padStart(3, "0")}`),
    );
    expect(new Set(cards.map((card) => list.props.keyExtractor?.(card, 0))).size).toBe(100);
    expect(list.props.initialNumToRender).toBeLessThan(100);
    expect(list.props.numColumns).toBe(1);
    expect(list.props.ListHeaderComponent).toBeTruthy();
    // RNTL 14 host-only tree: the FlatList composite is not an instance, so
    // the one-list-per-screen contract is pinned by the single scroll-host
    // testID query instead of a composite count.
    expect(screen.getAllByTestId(listId)).toHaveLength(1);
    expect(list.props.renderItem).toBeDefined();
    if (source === "city") expect(screen.getByTestId("link-guides")).toBeTruthy();
    else expect(screen.getByTestId("btn-guides-back")).toBeTruthy();
  });

  test("the 821px threshold uses two columns with unique route keys", async () => {
    await openCatalog("/explore", 821);
    await screen.findByTestId("guide-card-guide-001");
    const list = catalogList("scroll-explore");
    expect(list.props.numColumns).toBe(2);
    expect(list.props.columnWrapperStyle).toBeTruthy();
    expect(list.props.data).toHaveLength(100);
  });

  test("changing width across 821px keeps the list usable", async () => {
    await openCatalog("/explore", 820);
    await screen.findByTestId("guide-card-guide-001");
    expect(catalogList("scroll-explore").props.numColumns).toBe(1);
    const wide = { width: 821, height: 875, scale: 3, fontScale: 1 };
    jest.restoreAllMocks();
    await act(() => Dimensions.set({ window: wide, screen: wide }));
    expect(catalogList("scroll-explore").props.numColumns).toBe(2);
    expect(catalogList("scroll-explore").props.data).toHaveLength(100);
    expect(screen.getByTestId("guide-card-guide-001")).toBeTruthy();
  });

  test("narrow large-text layout keeps the header and cards in the scroll owner", async () => {
    await openCatalog("/explore", 320, 2);
    await screen.findByTestId("guide-card-guide-001");
    const list = catalogList("scroll-explore");
    expect(list.props.numColumns).toBe(1);
    expect(flatStyle({ props: { style: list.props.style } }).flex).toBe(1);
    expect(screen.getByText("Гданьск").props.maxFontSizeMultiplier).toBe(1.25);
    expect(screen.getByTestId("link-nearby")).toBeTruthy();
  });

  test("locale switching filters and restores the virtualized data", async () => {
    const services = await openCatalog("/explore", 411);
    await screen.findByTestId("guide-card-guide-001");
    await act(async () => {
      services.uiLocale.set("fr");
      await services.catalog?.controller.getState().refresh();
    });
    expect(catalogList("scroll-explore").props.data).toHaveLength(0);
    expect(screen.getByTestId("city-message")).toBeTruthy();
    await act(async () => {
      services.uiLocale.set("be");
      await services.catalog?.controller.getState().refresh();
    });
    expect(catalogList("scroll-explore").props.data).toHaveLength(100);
  });

  test("an offline refresh keeps cached rows and the notice in the same scroll owner", async () => {
    let offline = false;
    const services = await openCatalog("/explore", 411, 1, () => offline);
    await screen.findByTestId("guide-card-guide-001");
    offline = true;
    await act(async () => { await services.catalog?.controller.getState().refresh(); });
    expect(services.catalog?.controller.getState().surface.kind).toBe("offline");
    expect(catalogList("scroll-explore").props.data).toHaveLength(100);
    expect(screen.getByTestId("catalog-banner")).toBeTruthy();
    expect(screen.getByTestId("link-guides")).toBeTruthy();
  });

  test("the final virtualized row carries the rubric preview route", async () => {
    await openCatalog("/city/gdansk/guides", 411);
    await screen.findByTestId("guide-card-guide-001");
    const list = catalogList("scroll-guides");
    const last = (list.props.data as readonly CatalogGuideCard[])[99];
    const row = list.props.renderItem?.({
      item: last,
      index: 99,
      separators: { highlight: () => {}, unhighlight: () => {}, updateProps: () => {} },
    });
    expect(row).toMatchObject({ props: { children: { props: { card: { routeId: "guide-100" }, from: "rubric" } } } });
  });
});

describe("#217 Guides catalogue", () => {
  async function openRubric(ids: string[], firstAlsoFrench = false) {
    const routes = ids.map((id, i) => ({ route_id: id, version: "1", locales: i === 0 && firstAlsoFrench ? ["be", "fr"] : ["be"], layers: ["base"], ...(i === 0 ? {} : { product_id: "paid" }) }));
    const index = JSON.stringify({ schema_version: 1, revision: "r1", city_id: "gdansk", themes: [], collections: [],
      offers: ids.map((id, i) => ({ offer_id: "offer-" + id, ref: { kind: "guide", route_id: id, version: "1" },
        city_id: "gdansk", editorial_order: i, themes: [], localized: { title: { be: id, ...(i === 0 && firstAlsoFrench ? { fr: id } : {}) }, summary: { be: "Тэставы маршрут", ...(i === 0 && firstAlsoFrench ? { fr: "Parcours de test" } : {}) } },
        availability: { text_locales: i === 0 && firstAlsoFrench ? ["be", "fr"] : ["be"], audio_locales: i === 1 ? ["be"] : [] },
        access: i === 0 ? "free" : "paid" })) });
    const path = "discovery/gdansk/r1/index.json";
    const bytes = new TextEncoder().encode(index);
    const digest = await sha256(bytes);
    const published = JSON.stringify({ catalog_schema_version: 1, routes, discovery_index: {
      schema_version: 1, revision: "r1", path, bytes: bytes.byteLength, sha256: digest,
    }});
    let offline = false;
    const services = createServices({ catalogLoader: async rel => {
      if (offline) throw Error("offline");
      if (rel === "catalog.json") return published;
      if (rel === path) return index;
      throw Error("missing route");
    }, catalogSha256: sha256 });
    await services.catalog?.controller.getState().refresh();
    await renderRouter({ _layout: layoutWith(services), "city/[id]/guides": Guides }, { initialUrl: "/city/gdansk/guides" });
    return { services, goOffline: () => { offline = true; } };
  }
  test("one guide has no placeholder filter; measured free room alone admits panorama", async () => {
    await openRubric(["first"]);
    expect(await screen.findByTestId("guide-card-first")).toBeTruthy();
    expect(screen.queryByTestId("btn-guides-filters")).toBeNull();
    expect(screen.queryByText("Гданьск")).toBeNull();
    expect(screen.queryByTestId("guides-ad")).toBeNull();
    await fireEvent(screen.getByTestId("guides-list-wrapper"), "layout", { nativeEvent: { layout: { width: 390, height: 700, x: 0, y: 0 } } });
    await fireEvent(screen.getByTestId("scroll-guides"), "contentSizeChange", 390, 200);
    expect(screen.getByTestId("guides-panorama")).toBeTruthy();
    await fireEvent(screen.getByTestId("scroll-guides"), "contentSizeChange", 390, 690);
    expect(screen.queryByTestId("guides-panorama")).toBeNull();
  });
  test("real filters select subsets in catalogue order and hide on an empty language result", async () => {
    const { services, goOffline } = await openRubric(["first", "second", "third"]);
    await screen.findByTestId("guide-card-first");
    await fireEvent.press(screen.getByTestId("btn-guides-filters"));
    await fireEvent.press(screen.getByTestId("guides-filter-audio"));
    expect(Array.from(catalogList("scroll-guides").props.data ?? [], card => card.routeId)).toEqual(["second"]);
    await fireEvent.press(screen.getByTestId("guides-filter-free"));
    expect(Array.from(catalogList("scroll-guides").props.data ?? [], card => card.routeId)).toEqual(["first"]);
    await fireEvent.press(screen.getByTestId("guides-filter-all"));
    expect(Array.from(catalogList("scroll-guides").props.data ?? [], card => card.routeId)).toEqual(["first", "second", "third"]);
    goOffline();
    await act(async () => { await services.catalog?.controller.getState().refresh(); });
    expect(screen.getByTestId("catalog-banner")).toBeTruthy();
    expect(catalogList("scroll-guides").props.data).toHaveLength(3);
    await act(async () => { services.uiLocale.set("fr"); await services.catalog?.controller.getState().refresh(); });
    expect(screen.queryByTestId("btn-guides-filters")).toBeNull();
    expect(screen.getByTestId("city-message")).toBeTruthy();
    expect(catalogList("scroll-guides").props.data).toHaveLength(0);
  });

  test("invalidates the panorama measurement until the filtered list is measured again", async () => {
    await openRubric(["first", "second", "third"]);
    await screen.findByTestId("guide-card-first");
    await fireEvent.press(screen.getByTestId("btn-guides-filters"));
    await fireEvent(screen.getByTestId("guides-list-wrapper"), "layout", { nativeEvent: { layout: { width: 390, height: 700, x: 0, y: 0 } } });
    await fireEvent(screen.getByTestId("scroll-guides"), "contentSizeChange", 390, 400);
    expect(screen.getByTestId("guides-panorama")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("guides-filter-audio"));
    expect(screen.queryByTestId("guides-panorama")).toBeNull();
    await fireEvent(screen.getByTestId("scroll-guides"), "contentSizeChange", 390, 200);
    expect(screen.getByTestId("guides-panorama")).toBeTruthy();
  });

  test("falls back to all available guides when the chosen audio filter becomes unavailable", async () => {
    const { services } = await openRubric(["first", "second", "third"], true);
    await screen.findByTestId("guide-card-first");
    await fireEvent.press(screen.getByTestId("btn-guides-filters"));
    await fireEvent.press(screen.getByTestId("guides-filter-audio"));
    expect(Array.from(catalogList("scroll-guides").props.data ?? [], card => card.routeId)).toEqual(["second"]);
    await act(async () => { services.uiLocale.set("fr"); await services.catalog?.controller.getState().refresh(); });
    expect(screen.queryByTestId("btn-guides-filters")).toBeNull();
    expect(screen.queryByTestId("guides-filter-panel")).toBeNull();
    expect(Array.from(catalogList("scroll-guides").props.data ?? [], card => card.routeId)).toEqual(["first"]);
    expect(screen.getByTestId("guide-card-first")).toBeTruthy();
  });

  test("exposes exactly the active filter as selected to assistive technology", async () => {
    await openRubric(["first", "second", "third"]);
    await screen.findByTestId("guide-card-first");
    await fireEvent.press(screen.getByTestId("btn-guides-filters"));
    const expectSelected = (selected: string) => {
      for (const id of ["all", "free", "audio"]) {
        expect(screen.getByTestId("guides-filter-" + id).props.accessibilityState.selected).toBe(id === selected);
      }
    };
    expectSelected("all");
    await fireEvent.press(screen.getByTestId("guides-filter-audio"));
    expectSelected("audio");
    await fireEvent.press(screen.getByTestId("guides-filter-free"));
    expectSelected("free");
    await fireEvent.press(screen.getByTestId("guides-filter-all"));
    expectSelected("all");
  });
});
