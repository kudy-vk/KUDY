// G06.01.a (screens-and-transitions.md — Explore/Guides) — the «Гіды» rubric surface: the full list of the
// published guides in the canonical order, each exactly once (11 §16.1), Back
// to the city (NAV9). The rubric exists only with published content — the
// empty city renders its honest NAV3 message instead of an empty rubric.
// The [id] route of 19 §2.5 is display-shaped only in the MVP single-city
// catalog: the surface renders the active city and does not echo an
// unvalidated param (21 §3.2 — у MVP толькі актыўны Гданьск).
import { useState } from "react";
import { StyleSheet } from "react-native";
import SlidersIcon from "lucide-react-native/icons/sliders-horizontal";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useCatalogController } from "../../../controllers/catalog/useCatalogController";
import { useServices, useUiLocale } from "../../_layout";
import { ScreenHeader, ScreenHeaderAction } from "../../../components/screen-header";
import { darkTokens, tokens, type ThemeTokens } from "../../../components/design-tokens";
import { useThemeStyles } from "../../../components/theme";
import { CityCatalogBody, catalogGuides } from "../../../components/guide-card";
import { availableGuideFilters, GuideFilterPanel, type GuideFilter } from "../../../components/guides-filters";
import { AdContainer } from "../../../components/ad-container";
import { uiStrings } from "../../../components/ui-strings";
import { ScreenSurface } from "../../../components/screen-surface";

const createStyles = (palette: ThemeTokens) => StyleSheet.create({
  screen: {
    backgroundColor: palette.colorPaper,
    flex: 1,
  },
});
const lightStyles = createStyles(tokens);
const darkStyles = createStyles(darkTokens);

export default function Guides() {
  const styles = useThemeStyles(lightStyles, darkStyles);
  const services = useServices();
  // G14.04.d (16_delivery_backlog.md — G14.04.d): the words read the switchable display locale —
  // a switch re-renders them in place, no restart.
  const locale = useUiLocale();
  const controller = useCatalogController(services.catalog?.controller);
  // UX 02 (screens-and-transitions.md — Агульныя правілы пераходаў): the top inset clears the status bar and notch with
  // the native header off (AC4). APR-05 (android-play-readiness/README.md — APR-05): the bottom inset clears the navigation bar.
  const insets = useSafeAreaInsets();
  // G06.05 (16_delivery_backlog.md — G06.05, AC1/AC4): the shared words in the display locale and
  // the failed load's named retry.
  const strings = uiStrings(locale);
  const options = availableGuideFilters(catalogGuides(controller?.surface ?? null, locale));
  const [filter, setFilter] = useState<GuideFilter>("all");
  const [expanded, setExpanded] = useState(false);
  const selected = options.includes(filter) ? filter : "all";
  const canFilter = options.length > 1;
  return (
    <ScreenSurface
      style={[styles.screen, { paddingTop: insets.top + tokens.spaceL, paddingBottom: insets.bottom }]}
      testID="screen-Guides"
    >
      <ScreenHeader title={strings.guidesSection} locale={locale} backTestID="btn-guides-back" walk={services.walk}
        right={canFilter ? <ScreenHeaderAction glyph={SlidersIcon} label={strings.guidesFilters}
          onPress={() => setExpanded(value => !value)} expanded={expanded} testID="btn-guides-filters" /> : null} />
      {canFilter && expanded ? <GuideFilterPanel options={options} selected={selected} onSelect={setFilter} locale={locale} /> : null}
      <CityCatalogBody
        catalog={controller?.surface ?? null}
        onRetry={controller ? () => void controller.refresh() : undefined}
        variant="rubric"
        locale={locale}
        guidesFilter={selected}
        loadFacts={controller?.loadGuideCardFacts}
      />
      <AdContainer loaded={false} testID="guides-ad" />
    </ScreenSurface>
  );
}
