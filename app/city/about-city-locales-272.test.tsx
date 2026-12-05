import { expect, jest, test } from "@jest/globals";
import { act } from "@testing-library/react-native";
import { renderRouter, screen, within } from "expo-router/testing-library";

import AboutCity from "./[id]/about";
import { aboutCityStrings } from "../../components/about-city-strings";
import { createServices } from "../../controllers/createServices";
import { layoutWith } from "../../test/render-helpers";
import source from "../../contracts/ui-messages/source.json";
import en from "../../contracts/ui-messages/translations/en.json";
import uk from "../../contracts/ui-messages/translations/uk.json";
import zh from "../../contracts/ui-messages/translations/zh.json";
import sv from "../../contracts/ui-messages/translations/sv.json";
import cs from "../../contracts/ui-messages/translations/cs.json";
import es from "../../contracts/ui-messages/translations/es.json";
import fr from "../../contracts/ui-messages/translations/fr.json";
import de from "../../contracts/ui-messages/translations/de.json";
import pl from "../../contracts/ui-messages/translations/pl.json";
import nb from "../../contracts/ui-messages/translations/nb.json";
import da from "../../contracts/ui-messages/translations/da.json";
import pt from "../../contracts/ui-messages/translations/pt.json";
import it from "../../contracts/ui-messages/translations/it.json";

jest.mock("react-native-gesture-handler", () => {
  const { gestureHandlerMock } = require("../../test/gesture-handler-mock") as typeof import("../../test/gesture-handler-mock");
  return gestureHandlerMock();
});

jest.mock("../../contracts/ui-locales", () => {
  const actual = jest.requireActual("../../contracts/ui-locales") as typeof import("../../contracts/ui-locales");
  return { ...actual, OPEN_UI_LOCALES: [...actual.COMPLETE_UI_LOCALES] };
});

const translations = { en, uk, zh, sv, cs, es, fr, de, pl, nb, da, pt, it };
const records = source.records.filter(({ id }) => id.startsWith("native.aboutCity."));

test("criteria 2 and 6: each source key has a translation and selects it rather than fallback", () => {
  expect(records.length).toBeGreaterThan(0);
  for (const [locale, catalogue] of Object.entries(translations)) {
    const values = new Map(catalogue.records.map(({ id, value }) => [id, value]));
    for (const { id, parameters } of records) {
      const value = values.get(id);
      expect({ locale, id, value }).toEqual({ locale, id, value: expect.stringMatching(/\S/) });
      if (typeof value !== "string") throw new Error(`Missing ${locale}: ${id}`);
      let actual: unknown = aboutCityStrings(locale);
      for (const key of id.slice("native.aboutCity.".length).split(".")) {
        expect(actual).toEqual(expect.any(Object));
        actual = Reflect.get(actual as object, key);
      }
      if (parameters.length > 0) {
        expect(actual).toEqual(expect.any(Function));
        const args = parameters.map(({ type }) => type === "number" ? 123 : "example");
        actual = Reflect.apply(actual as (...args: (string | number)[]) => string, undefined, args);
      }
      const expected = parameters.reduce((text, parameter) =>
        text.replaceAll(`\${${parameter.name}}`, parameter.type === "number" ? "123" : "example"), value);
      expect({ locale, id, actual }).toEqual({ locale, id, actual: expected });
    }
  }
});

test("criterion 6: selecting every supported locale wires its catalogue to the screen", async () => {
  const services = createServices({});
  await renderRouter({
    _layout: layoutWith(services),
    "city/[id]/about": AboutCity,
  }, { initialUrl: "/city/gdansk/about" });

  for (const locale of ["be", "en", "uk", "zh", "sv", "cs", "es", "fr", "de", "pl", "nb", "da", "pt", "it"] as const) {
    await act(() => services.uiLocale.set(locale));
    const airportId = "native.aboutCity.head.airport";
    const expected = locale === "be"
      ? records.find(({ id }) => id === airportId)?.source
      : translations[locale].records.find(({ id }) => id === airportId)?.value;
    expect(expected).toEqual(expect.stringMatching(/\S/));
    expect(within(screen.getByTestId("about-page-airport")).getByText(expected!)).toBeTruthy();
  }
});

test("criterion 6: an unknown locale falls back to English (L1)", () => {
  expect(aboutCityStrings("unknown-locale")).toEqual(aboutCityStrings("en"));
});
