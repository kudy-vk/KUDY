// #214: internal screens use an icon-only Back in the shared header; legacy surfaces remain unchanged.
import { describe, expect, test } from "@jest/globals";
import { fireEvent, renderRouter, screen, within } from "expo-router/testing-library";

import { placeDetailStrings } from "../controllers/place/placeDetailController";
import { runMapStrings } from "../controllers/run/runMap";
import { frameRoutes, layoutWith, flatStyle, getByType } from "../test/render-helpers";
import { createServices } from "../controllers/createServices";
import { uiStrings } from "../components/ui-strings";

// Frame tests use the honest no-ports build; live-walk cases supply only the existing walk port.

test("«Побач» has its one back and it returns to the city (AC2)", async () => {
  await renderRouter(frameRoutes(), { initialUrl: "/explore" });
  await fireEvent.press(await screen.findByTestId("link-nearby"));
  expect(await screen.findByTestId("screen-Map")).toBeTruthy();
  expect(screen.queryAllByText(/←/)).toHaveLength(0);
  await fireEvent.press(screen.getByTestId("btn-map-back"));
  expect(await screen.findByTestId("screen-Explore")).toBeTruthy();
});

test.each([
  ["guides", "/city/gdansk/guides", "btn-guides-back", "Назад", "screen-Guides"],
  ["about", "/city/gdansk/about", "btn-about-back", "Назад", "screen-AboutCity"],
  ["preview", "/route/r1", "btn-preview-back", "Назад", "screen-Route preview"],
  ["place", "/place/p1", "btn-place-back", "Назад", "screen-Place detail"],
  ["run", "/run/r1", "btn-run-back", "Назад", "screen-Run"],
  ["my", "/my", "btn-my-back", "Назад", "screen-KUDY"],
  ["discovery", "/discovery", "btn-discovery-back", "Назад", "screen-Discovery"],
  ["collection", "/collection/c1", "btn-collection-back", "Назад", "screen-Collection"],
  ["feedback", "/feedback", "btn-feedback-back", "Назад", "screen-Feedback"],
  ["map", "/map", "btn-map-back", "Назад", "screen-Map"],
  ["not-found", "/definitely/missing", "btn-not-found-back", "Назад", "screen-Not found"],
])("the %s screen hosts exactly one accessible back", async (_name, url, backId, label, screenId) => {
  await renderRouter(frameRoutes(), { initialUrl: url });
  expect(await screen.findByTestId(screenId)).toBeTruthy();
  const back = screen.getByTestId(backId);
  if (_name === "about" || _name === "not-found") expect(within(back).getByText(label)).toBeTruthy();
  else {
    expect(within(back).queryByText(label)).toBeNull();
    const header = screen.getByTestId("screen-header");
    expect(within(header).getByTestId(backId)).toBeTruthy();
    const title = within(header).getByTestId("screen-header-title");
    expect(title.props.numberOfLines).toBe(1);
    expect(title.props.ellipsizeMode).toBe("tail");
    expect(title.props.accessibilityLabel).toBe(title.props.children);
    expect(screen.queryByTestId("btn-walk-mode")).toBeNull();
    expect(flatStyle(back).minWidth).toBeGreaterThanOrEqual(44);
    expect(flatStyle(back).minHeight).toBeGreaterThanOrEqual(44);
  }
  expect(back.props.accessibilityRole).toBe("button");
  expect(back.props.accessibilityLabel).toBe(label);
});

test("the start surface stays back-free (AC2)", async () => {
  await renderRouter(frameRoutes(), { initialUrl: "/explore" });
  expect(await screen.findByTestId("screen-Explore")).toBeTruthy();
  expect(screen.queryAllByText(/←/)).toHaveLength(0);
});

test("the back word lives in the one chrome dictionary, arrow-free (results G25.04.md — іконкавы слой)", async () => {
  // The chrome catalog is the single source of the back caption: the value
  // carries no text arrow (the arrow is the Lucide glyph BackButton
  // renders), and neither surface dictionary holds its own copy — a
  // re-added copy or arrow turns this red.
  for (const locale of ["be", "en"] as const) {
    for (const key of ["back", "backToCity"] as const) {
      const label = `${locale}.${key}`;
      expect(`${label}:${uiStrings(locale)[key].includes("←")}`).toBe(`${label}:false`);
    }
  }
  expect("back" in placeDetailStrings("be")).toBe(false);
  expect("back" in runMapStrings("be")).toBe(false);
  expect("back" in placeDetailStrings("en")).toBe(false);
  expect("back" in runMapStrings("en")).toBe(false);
});

test.each(["/city/gdansk/guides", "/route/r1", "/my", "/map", "/discovery", "/place/p1", "/collection/c1", "/feedback"])(
  "#214: %s has one icon-only live-walk action inside its header",
  async (initialUrl) => {
    const services = createServices({ runSession: { liveSession: () => ({ routeId: "route-map", title: "Test walk" }) } });
    const rendered = await renderRouter({ ...frameRoutes(), "_layout": layoutWith(services) }, { initialUrl });
    const header = await screen.findByTestId("screen-header");
    const action = within(header).getByTestId("btn-walk-mode");
    expect(screen.getAllByTestId("btn-walk-mode")).toHaveLength(1);
    expect(action.props.accessibilityLabel).toBe(uiStrings("be").walk);
    expect(within(action).queryByText(uiStrings("be").walk)).toBeNull();
    expect(getByType(action, "RNSVGSvgView").props.className).toBe("lucide lucide-footprints");
    expect(flatStyle(action).minWidth).toBeGreaterThanOrEqual(44);
    expect(flatStyle(action).minHeight).toBeGreaterThanOrEqual(44);
    await fireEvent.press(action);
    const run = await screen.findByTestId("screen-Run");
    expect(rendered.getPathname()).toBe("/run/route-map");
    expect(within(run).queryByTestId("btn-walk-mode")).toBeNull();
  },
);
