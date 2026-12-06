// UX 02 (screens-and-transitions.md — Агульныя правілы пераходаў) — the one back element of the navigation frame: every
// screen except the start surface renders exactly one (AC2). G06.10 (results
// G25.04.md — іконкавы слой): the one back image is the Lucide arrow; the accessible word comes from the one
// dictionary (ui-strings) — no text arrow glyph and no per-screen caption
// copy exists; the arrow renders through CanonIcon so the icon layer's
// token-resolved color/size and the §9 label contract hold. The legacy visible label lives
// in a <Text> child — a bare string in Pressable renders invisible and
// throws the LogBox «Text strings must be rendered» warning (the bare-string
// Pressable class) — and the touch target is ≥48×48dp, hitSlop adds forgiveness.
// Navigation only (screens-and-transitions: Back — навігацыя, не каманда).
// Lives in components/, not app/: expo-router treats every app/ file as a
// route (docs/architecture/19_class_and_module_map.md — the components zone) — the WalkButton precedent.
import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";

import ArrowLeftIcon from "lucide-react-native/icons/arrow-left";

import { CanonIcon } from "./canon-icon";
import { darkTokens, tokens, type ThemeTokens } from "./design-tokens";
import { useThemeStyles, useThemeTokens } from "./theme";
import { ScaledText } from "./scaled-text";

const createStyles = (palette: ThemeTokens) => StyleSheet.create({
  touch: {
    alignItems: "flex-start",
    justifyContent: "center",
    marginBottom: palette.spaceM,
    minHeight: 48,
    minWidth: 48,
  },
  touchCompact: {
    marginBottom: 0,
  },
  iconOnly: { alignItems: "center", width: 48, height: 48, flexShrink: 0, marginBottom: 0 },
  row: {
    alignItems: "center",
    columnGap: palette.spaceS,
    flexDirection: "row",
  },
  label: {
    color: palette.colorAccent,
    fontSize: palette.fontBaseSize,
  },
});
const lightStyles = createStyles(tokens);
const darkStyles = createStyles(darkTokens);

export function BackButton({
  compact = false,
  iconOnly = false,
  label,
  onPress,
  testID,
}: {
  compact?: boolean;
  iconOnly?: boolean;
  label: string;
  onPress?: () => void;
  testID: string;
}) {
  const styles = useThemeStyles(lightStyles, darkStyles);
  const palette = useThemeTokens();
  const router = useRouter();
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      hitSlop={{ bottom: 8, left: 8, right: 8, top: 8 }}
      onPress={onPress ?? (() => router.back())}
      style={iconOnly ? [styles.touch, styles.iconOnly] : compact ? [styles.touch, styles.touchCompact] : styles.touch}
      testID={testID}
    >
      <View style={styles.row}>
        <CanonIcon glyph={ArrowLeftIcon} label={label} color={palette.colorAccent} size={iconOnly ? 22 : undefined} />
        {!iconOnly ? <ScaledText style={styles.label}>{label}</ScaledText> : null}
      </View>
    </Pressable>
  );
}
