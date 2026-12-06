// #214 / UI99-1: the shared internal navigation row. No destination caption.
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { CanonIcon, type CanonGlyph } from "./canon-icon";
import { PressableSurface } from "./pressable-surface";
import type { Services } from "../controllers/createServices";
import { BackButton } from "./back-button";
import { WalkButton } from "./walk-button";
import { ScaledText } from "./scaled-text";
import { tokens } from "./design-tokens";
import { useThemeTokens } from "./theme";
import { uiStrings } from "./ui-strings";

const styles = StyleSheet.create({
  action: { width: 48, height: 48, flexShrink: 0, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", minHeight: 56, flexShrink: 0, gap: 4 },
  title: { flex: 1, minWidth: 0, textAlign: "center", fontSize: tokens.fontTitleSize, fontFamily: tokens.fontFamilyUi, fontWeight: tokens.fontWeightStrong },
});

export function ScreenHeader({ title, locale, backTestID, onBack, walk, right, titleTestID = "screen-header-title", liveRegion }: {
  title: string;
  locale: string;
  backTestID: string;
  onBack?: () => void;
  walk?: Services["walk"];
  right?: ReactNode;
  titleTestID?: string;
  liveRegion?: "polite";
}) {
  const palette = useThemeTokens();
  return (
    <View style={styles.row} testID="screen-header">
      <BackButton iconOnly label={uiStrings(locale).back} onPress={onBack} testID={backTestID} />
      <ScaledText accessibilityRole="header" accessibilityLabel={title} accessibilityLiveRegion={liveRegion} numberOfLines={1} ellipsizeMode="tail" style={[styles.title, { color: palette.colorInk }]} testID={titleTestID}>{title}</ScaledText>
      {right}
      {walk ? <WalkButton walk={walk} locale={locale} header /> : null}
    </View>
  );
}

export function ScreenHeaderAction({ glyph, label, onPress, testID, expanded }: {
  glyph: CanonGlyph;
  label: string;
  onPress: () => void;
  testID: string;
  expanded?: boolean;
}) {
  const palette = useThemeTokens();
  return (
    <PressableSurface accessibilityRole="button" accessibilityLabel={label} accessibilityState={expanded === undefined ? undefined : { expanded }} onPress={onPress} style={styles.action} testID={testID}>
      <CanonIcon glyph={glyph} label={label} color={palette.colorAccent} size={22} />
    </PressableSurface>
  );
}
