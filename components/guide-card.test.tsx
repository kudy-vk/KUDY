// G06.01.a (screens-and-transitions.md — Explore/Guides) — the responsive boundary of the scheme
// (screens-and-transitions.md, Explore row): one column below 821 px, two
// columns at 821 px and above. Colocated with the module it tests in
// components/ (docs/architecture/19_class_and_module_map.md — moved out of app/ with guide-card.tsx).
import { describe, expect, test } from "@jest/globals";

import { isWide } from "./guide-card";

describe("responsive split (one column < 821 px, two ≥ 821 px)", () => {
  test("820 px stays one column, 821 px is the two-column edge", async () => {
    expect(isWide(820)).toBe(false);
    expect(isWide(821)).toBe(true);
  });
});

// G21.17 (issue #551) — the surfaces' text-locale selection rule: the pure
// filter over the card facts (all eight UI locales) and the two honest empty
// states of the city catalog view (the language explanation vs NAV3's «не
// апублікавана»; neither is a service failure).
import { act, fireEvent, render, renderHook, screen } from "@testing-library/react-native";

import type { CatalogGuideCard } from "../controllers/catalog/catalogController";
import { CatalogStateView, visibleGuides } from "./guide-card";
import { uiStrings } from "./ui-strings";

const card = (routeId: string, textLocales: readonly string[]): CatalogGuideCard => ({
  routeId,
  version: "1",
  offerId: `offer-${routeId}`,
  title: routeId,
  summary: null,
  textLocales,
  audioLocales: [],
  localesKnown: true,
  access: "free",
  editorialOrder: 1,
  estimatedDuration: null,
});

const ready = (guides: readonly CatalogGuideCard[]) => ({ kind: "ready" as const, guides, degraded: null });

describe("selected_text_locale_filter", () => {
  test("the be/en-only list is visible to be and en, hidden to the six other UI locales", async () => {
    const guides = [card("g1", ["be", "en"])];
    for (const locale of ["be", "en", "uk", "de", "es", "fr", "cs", "sv"] as const) {
      const visible = visibleGuides(guides, locale);
      expect(visible).toHaveLength(locale === "be" || locale === "en" ? 1 : 0);
    }
  });

  test("an offer shows only in the locales its published text covers", async () => {
    const guides = [card("fr-only", ["fr"]), card("multi", ["be", "en", "uk", "de", "es", "fr", "cs", "sv"])];
    expect(visibleGuides(guides, "fr").map((c) => c.routeId)).toEqual(["fr-only", "multi"]);
    expect(visibleGuides(guides, "be").map((c) => c.routeId)).toEqual(["multi"]);
  });
});

describe("empty_locale_catalogue", () => {
  // The be-fallback probe rotated de→fr→es→cs→sv as G21.10, G21.12
  // (2026-10-03-single-source-translations.md — G21.12), G21.11 and G21.13 landed their catalogues — each landing
  // retires its code. G21.14 (2026-10-03-single-source-translations.md — G21.14) lands sv, and #376 lands pl:
  // the fallback probe rides an unregistered code (eo), while sv and pl assert
  // their own words beside it.
  test("guides exist in other languages — the filtered-empty state explains the language", async () => {
    await render(<CatalogStateView state={ready([card("g1", ["be", "en"])])} variant="rubric" locale="eo" />);
    expect(screen.getByTestId("city-message").props.children).toBe(uiStrings("be").textLocaleEmpty);
  });

  test("nothing is published at all — NAV3's honest empty stays", async () => {
    await render(<CatalogStateView state={ready([])} variant="rubric" locale="eo" />);
    expect(screen.getByTestId("city-message").props.children).toBe(uiStrings("be").notPublished);
  });

  test("G21.14 (2026-10-03-single-source-translations.md — G21.14): sv and pl render their own filtered-empty and not-published words", async () => {
    await render(<CatalogStateView state={ready([card("g1", ["be", "en"])])} variant="rubric" locale="sv" />);
    expect(screen.getByTestId("city-message").props.children).toBe("Det finns ännu inga guider med text på det här språket.");
    await render(<CatalogStateView state={ready([])} variant="rubric" locale="sv" />);
    expect(screen.getByTestId("city-message").props.children).toBe("ej publicerad");
    await render(<CatalogStateView state={ready([card("g1", ["be", "en"])])} variant="rubric" locale="pl" />);
    expect(screen.getByTestId("city-message").props.children).toBe("Brak przewodników z tekstem w tym języku.");
    await render(<CatalogStateView state={ready([])} variant="rubric" locale="pl" />);
    expect(screen.getByTestId("city-message").props.children).toBe("nieopublikowane");
  });
});

// #215 — the one photo place (the kit offer anatomy): with a photo the card
// frames a 64×64 slot left of the title; without one the card keeps today's
// stacked look — the live screens pass no photo until their migration tasks
// (#216–#227). GuideCard opens the preview through expo-router's Link, so
// the render rides the router testing library.
import { View } from "react-native";
import { renderRouter } from "expo-router/testing-library";
import { within } from "@testing-library/react-native";

import { tokens } from "./design-tokens";
import { GuideCard } from "./guide-card";
import { useGuideCardFacts } from "./guide-card-visual";
import type { GuideCardFacts } from "../services/catalog/types";

describe("guide card photo place (#215)", () => {
  test("with a photo — the framed 64×64 place renders beside the title", async () => {
    await renderRouter(
      {
        index: () => (
          <GuideCard
            card={card("g-photo", ["be"])}
            photo={<View testID="synthetic-photo" style={{ backgroundColor: "#d8d2c6", flex: 1 }} />}
          />
        ),
      },
      { initialUrl: "/" },
    );
    const place = screen.getByTestId("guide-card-photo");
    expect(place.props.style).toMatchObject({ width: 64, height: 64, borderColor: tokens.colorLine });
    expect(within(place).getByTestId("synthetic-photo")).toBeTruthy();
  });

  test("without a photo — no place renders, the card keeps its stacked look", async () => {
    await renderRouter({ index: () => <GuideCard card={card("g-plain", ["be"])} /> }, { initialUrl: "/" });
    expect(screen.queryByTestId("guide-card-photo")).toBeNull();
  });
});

describe('#217 rubric metadata', () => {
  test('uses the approved fallback and omits unavailable route facts', async () => {
    await renderRouter({ index: () => <GuideCard card={card("plain", ["be"])} from="rubric" /> });
    expect(screen.getByTestId("guide-cover-vignette")).toBeTruthy();
    expect(screen.queryByTestId("guide-card-facts")).toBeNull();
  });
  test('loads versioned facts, uses photo and returns to vignette on image error', async () => {
    const guide = { ...card("g", ["be"]), estimatedDuration: { min_minutes: 45, max_minutes: 60, basis: "author_estimate" } };
    const loadFacts = async (id: string, version: string) => {
      expect([id, version]).toEqual(["g", "1"]);
      return { durationMin: 45, stopCount: 3, coverUri: "https://catalog.test/cover.webp" };
    };
    await renderRouter({ index: () => <GuideCard card={guide} from="rubric" loadFacts={loadFacts} /> });
    expect(await screen.findByText(uiStrings("be").stopsCount(3))).toBeTruthy();
    expect(screen.getByText(uiStrings("be").durationRange(45, 60))).toBeTruthy();
    const image = await screen.findByTestId("guide-cover-image");
    await fireEvent(image, "error", { nativeEvent: { error: "offline" } });
    expect(screen.getByTestId("guide-cover-vignette")).toBeTruthy();
  });
});

describe("#217 card facts request races", () => {
  function pendingFacts() {
    let resolve!: (value: GuideCardFacts | null) => void;
    let reject!: (reason: Error) => void;
    const promise = new Promise<GuideCardFacts | null>((yes, no) => { resolve = yes; reject = no; });
    return { promise, resolve, reject };
  }
  const oldFacts: GuideCardFacts = { durationMin: 30, stopCount: 2, coverUri: null };
  const newFacts: GuideCardFacts = { durationMin: 60, stopCount: 5, coverUri: null };

  for (const change of ["version", "route"] as const) {
    for (const outcome of ["resolve", "reject"] as const) {
      test("ignores stale " + outcome + " after changing " + change, async () => {
        const old = pendingFacts();
        const next = pendingFacts();
        const initial = card("g1", ["be"]);
        const updated = change === "version" ? { ...initial, version: "2" } : { ...initial, routeId: "g2" };
        const calls: string[][] = [];
        const load = (id: string, version: string) => {
          calls.push([id, version]);
          return id === initial.routeId && version === initial.version ? old.promise : next.promise;
        };
        const hook = await renderHook(({ guide }: { guide: CatalogGuideCard }) => useGuideCardFacts(guide, load), { initialProps: { guide: initial } });
        expect(hook.result.current).toBeNull();
        await hook.rerender({ guide: updated });
        expect(calls).toEqual([[initial.routeId, initial.version], [updated.routeId, updated.version]]);
        expect(hook.result.current).toBeNull();
        await act(async () => { next.resolve(newFacts); });
        expect(hook.result.current).toEqual(newFacts);
        await act(async () => {
          if (outcome === "resolve") old.resolve(oldFacts);
          else old.reject(new Error("late failure"));
        });
        expect(hook.result.current).toEqual(newFacts);
      });
    }
  }

  for (const change of ["version", "route"] as const) {
    test("does not display previous facts while changing " + change + " or on failure", async () => {
      const next = pendingFacts();
      const initial = card("g1", ["be"]);
      const updated = change === "version" ? { ...initial, version: "2" } : { ...initial, routeId: "g2" };
      const load = (id: string, version: string) => id === initial.routeId && version === initial.version ? Promise.resolve(oldFacts) : next.promise;
      const hook = await renderHook(({ guide }: { guide: CatalogGuideCard }) => useGuideCardFacts(guide, load), { initialProps: { guide: initial } });
      await act(async () => {});
      expect(hook.result.current).toEqual(oldFacts);
      await hook.rerender({ guide: updated });
      expect(hook.result.current).toBeNull();
      await act(async () => { next.reject(new Error("offline")); });
      expect(hook.result.current).toBeNull();
    });
  }
});
