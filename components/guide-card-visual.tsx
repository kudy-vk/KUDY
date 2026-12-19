// #217: the rubric uses the approved vignette and real public cover when available.
import { useEffect, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import ClockIcon from "lucide-react-native/icons/clock";
import MapPinIcon from "lucide-react-native/icons/map-pin";
import BookOpenIcon from "lucide-react-native/icons/book-open";
import HeadphonesIcon from "lucide-react-native/icons/headphones";
import type { CatalogGuideCard, GuideCardFacts } from "../services/catalog/types";
import { ScaledText } from "./scaled-text";
import { CanonIcon } from "./canon-icon";
import { tokens } from "./design-tokens";
import { useThemeTokens } from "./theme";
import { uiStrings } from "./ui-strings";

export type LoadGuideCardFacts = (routeId: string, version: string) => Promise<GuideCardFacts | null>;

export function useGuideCardFacts(card: CatalogGuideCard, load: LoadGuideCardFacts | undefined) {
  const { routeId, version } = card;
  const [result, setResult] = useState<{ routeId: string; version: string; facts: GuideCardFacts | null } | null>(null);
  useEffect(() => {
    if (!load) return;
    let active = true;
    void load(routeId, version).then(facts => {
      if (active) setResult({ routeId, version, facts });
    }, () => {
      // The card retains catalogue facts and its decorative fallback.
      if (active) setResult({ routeId, version, facts: null });
    });
    return () => { active = false; };
  }, [load, routeId, version]);
  return result?.routeId === routeId && result.version === version ? result.facts : null;
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: tokens.spaceS, maxWidth: "100%", flexShrink: 1 },
  fact: { flexDirection: "row", alignItems: "center", gap: 4, flexShrink: 1 },
  text: { fontSize: 13, flexShrink: 1 },
  cover: { width: "100%", height: "100%" },
});

export function GuideCover({ uri }: { uri: string | null }) {
  const palette = useThemeTokens();
  const [failedUri, setFailedUri] = useState<string | null>(null);
  if (uri && uri !== failedUri) {
    return <Image source={{ uri }} style={styles.cover} resizeMode="cover" accessible={false}
      onError={() => setFailedUri(uri)} testID="guide-cover-image" />;
  }
  // Same geometry as the approved #217 vignette in polish-enhancers.mjs.
  return <Svg width="100%" height="100%" viewBox="0 0 64 64" accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants" testID="guide-cover-vignette">
    <Circle cx={32} cy={32} r={24} fill="none" stroke={palette.colorEngrave} strokeWidth={1} strokeDasharray="2 3" opacity={0.45} />
    <Path d="M18 44 C 22 30, 42 34, 46 20" fill="none" stroke={palette.colorEngrave} strokeWidth={1.8} strokeLinecap="round" />
    <Circle cx={18} cy={44} r={3.2} fill={palette.colorEngrave} />
    <Circle cx={32} cy={32} r={2.6} fill={palette.colorCard} stroke={palette.colorEngrave} strokeWidth={1.6} />
    <Circle cx={46} cy={20} r={3.5} fill={palette.colorAccent} />
  </Svg>;
}

export function guideFactLabels(card: CatalogGuideCard, facts: GuideCardFacts | null, locale: string) {
  const strings = uiStrings(locale);
  const duration = card.estimatedDuration;
  return {
    duration: duration ? (duration.min_minutes === duration.max_minutes ? strings.durationMinutes(duration.min_minutes) : strings.durationRange(duration.min_minutes, duration.max_minutes))
      : facts?.durationMin != null ? strings.durationMinutes(facts.durationMin) : null,
    stops: facts?.stopCount != null ? strings.stopsCount(facts.stopCount) : null,
    languages: card.localesKnown
      ? [strings.textAudioLine(card.textLocales, card.audioLocales), ...(card.audioLocales.length ? [] : [strings.guideNoAudio])].join(". ")
      : strings.languagesLine(card.textLocales),
  };
}

export function GuideFactsLine({ labels, locale }: { labels: ReturnType<typeof guideFactLabels>; locale: string }) {
  const palette = useThemeTokens();
  const strings = uiStrings(locale);
  return <View style={styles.row} testID="guide-card-facts">
    {labels.duration ? <View style={styles.fact}><CanonIcon glyph={ClockIcon} size={14} color={palette.colorAccent} label={strings.durationLabel} />
      <ScaledText style={[styles.text, { color: palette.colorMuted }]}>{labels.duration}</ScaledText></View> : null}
    {labels.stops ? <View style={styles.fact}><CanonIcon glyph={MapPinIcon} size={14} color={palette.colorAccent} label={strings.stopsLabel} />
      <ScaledText style={[styles.text, { color: palette.colorMuted }]}>{labels.stops}</ScaledText></View> : null}
  </View>;
}

export function RubricLanguages({ card, locale }: { card: CatalogGuideCard; locale: string }) {
  const palette = useThemeTokens();
  const strings = uiStrings(locale);
  if (!card.localesKnown) return <ScaledText style={[styles.text, { color: palette.colorMuted }]}>{strings.languagesLine(card.textLocales)}</ScaledText>;
  return <View style={styles.row} testID="guide-card-languages">
    <View style={styles.fact}><CanonIcon glyph={BookOpenIcon} size={14} color={palette.colorAccent} label={strings.languagesLine(card.textLocales)} />
      <ScaledText style={[styles.text, { color: palette.colorMuted }]}>{card.textLocales.map(code => code.toUpperCase()).join(" · ") || "—"}</ScaledText></View>
    <View style={styles.fact}><CanonIcon glyph={HeadphonesIcon} size={14} color={palette.colorAccent} label={card.audioLocales.length ? strings.guidesWithAudio : strings.guideNoAudio} />
      <ScaledText style={[styles.text, { color: palette.colorMuted }]}>{card.audioLocales.map(code => code.toUpperCase()).join(" · ") || "—"}</ScaledText></View>
  </View>;
}
