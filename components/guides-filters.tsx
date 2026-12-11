// #217: offer filters are meaningful only when they select a strict subset
// of the already language-filtered catalogue. Never manufacture categories.
import { StyleSheet, View } from "react-native";
import type { CatalogGuideCard } from "../services/catalog/types";
import { PressableSurface } from "./pressable-surface";
import { ScaledText } from "./scaled-text";
import { contentWidthStyle } from "./content-width";
import { tokens } from "./design-tokens";
import { useThemeTokens } from "./theme";
import { uiStrings } from "./ui-strings";

export type GuideFilter = "all" | "free" | "audio";
export function filterGuides(cards: readonly CatalogGuideCard[], filter: GuideFilter) {
  return filter === "all" ? cards : cards.filter(card =>
    filter === "free" ? card.access === "free" : card.localesKnown && card.audioLocales.length > 0);
}
export function availableGuideFilters(cards: readonly CatalogGuideCard[]): GuideFilter[] {
  return (["all", "free", "audio"] as const).filter(filter => {
    const count = filterGuides(cards, filter).length;
    return filter === "all" || (count > 0 && count < cards.length);
  });
}

const styles = StyleSheet.create({
  panel: { ...contentWidthStyle, flexDirection: "row", flexWrap: "wrap", gap: tokens.spaceS, paddingHorizontal: tokens.spaceL, paddingBottom: tokens.spaceM },
  chip: { borderWidth: 1, borderRadius: tokens.radiusPill, paddingHorizontal: tokens.spaceM, paddingVertical: tokens.spaceS, justifyContent: "center" },
});
export function GuideFilterPanel({ options, selected, onSelect, locale }: {
  options: readonly GuideFilter[]; selected: GuideFilter; onSelect: (filter: GuideFilter) => void; locale: string;
}) {
  const palette = useThemeTokens();
  const strings = uiStrings(locale);
  const labels = { all: strings.guidesAll, free: strings.access.free, audio: strings.guidesWithAudio };
  return <View style={[styles.panel, { borderBottomColor: palette.colorLine, borderBottomWidth: StyleSheet.hairlineWidth }]} testID="guides-filter-panel">
    {options.map(filter => <PressableSurface key={filter} testID={"guides-filter-" + filter}
      accessibilityRole="button" accessibilityState={{ selected: filter === selected }}
      accessibilityLabel={labels[filter]} onPress={() => onSelect(filter)}
      style={[styles.chip, { borderColor: filter === selected ? palette.colorAccent : palette.colorLine,
        backgroundColor: filter === selected ? palette.colorAccent : palette.colorCard }]}>
      <ScaledText style={{ color: filter === selected ? palette.colorAccentInk : palette.colorInk }}>{labels[filter]}</ScaledText>
    </PressableSurface>)}
  </View>;
}
