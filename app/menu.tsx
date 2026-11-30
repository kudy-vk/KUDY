import { useCallback, useState, useSyncExternalStore } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useServices, useUiLocale } from "./_layout";
import { AdContainer } from "../components/ad-container";
import { CityPanorama } from "../components/city-panorama";
import { LanguageOnboardingSheet } from "../components/language-onboarding-sheet";
import { HomeMapMenu, cityMenuConfig } from "../components/city-map-menu";
import { DragonOverlayMount, dragonStrings, useDragonOverlayClock } from "../components/dragon-overlay";
import { tokens } from "../components/design-tokens";
import { PressableSurface } from "../components/pressable-surface";
import { ScaledText } from "../components/scaled-text";
import { useScreenStyles } from "../components/screen-styles";
import { useThemeTokens } from "../components/theme";
import { WalkButton } from "../components/walk-button";
import { uiStrings } from "../components/ui-strings";
import { ScreenSurface } from "../components/screen-surface";
import { dragonOverlayStore, showDragonCheer, showDragonCurious, showDragonInvite, showDragonReaction, showDragonSecret, type DragonReactionKind } from "../controllers/dragon/dragonOverlayController";

// Issue #216 (M11) — the main screen per the approved mocket menu.html:
// the header (brand, city name on the right, the walk button), the «Куды
// сёння?» display heading, the map-parts block ending at 5/8 of the screen
// height (measured from the top edge together with the status bar, per the
// README verdict), the engraved panorama resting on the bottom edge of the
// free space, and the ad zone always last (M6). No scrolling: the map fits
// its block — the square 1600×1600 drawing area is sized to the smaller of
// the canvas sides, the letterbox stays transparent like the mockup's dark
// phone. The screen never makes network requests and renders no dragon of
// its own; the option-A dragon overlay (components/dragon-overlay.tsx) may
// play over the assembled screen when a reaction is triggered — while idle
// it renders nothing and takes no taps (pointerEvents none). The demo
// trigger row below appears only in EXPO_PUBLIC_DEMO_MODE builds.
// M1/README verdict, pinned by a test: the block height is 5/8 of the FULL
// screen height minus the status-bar inset.
export function menuTopBlockHeight(height: number, statusInset: number): number {
  return height * 5 / 8 - statusInset;
}

export default function Menu() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const palette = useThemeTokens();
  const themedStyles = useScreenStyles();
  const locale = useUiLocale();
  const services = useServices();
  const needsOnboarding = useSyncExternalStore(
    services.uiLocale.subscribe,
    () => services.uiLocale.needsOnboarding?.() ?? false,
  );
  const router = useRouter();
  const [visit, setVisit] = useState(0);
  const [revealedVisit, setRevealedVisit] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);
  // The dragon overlay's sampling clock — the screen owns it the way the
  // splash route owns elapsedMs (the animated-splash driver idiom); the
  // reduced-motion read matches the splash route's.
  const reduceMotion = useReducedMotion() ?? false;
  const dragonNow = useDragonOverlayClock(dragonOverlayStore, reduceMotion);
  useFocusEffect(useCallback(() => {
    setVisit(value => value + 1);
    setFocused(true);
    return () => setFocused(false);
  }, []));
  // The mockup measures 5/8 from the top edge: block height = 5/8·h − status.
  const topBlockHeight = menuTopBlockHeight(height, insets.top);
  const canvasWidth = Math.max(1, Math.min(430, width - insets.left - insets.right));
  // Initial canvas estimate (header + heading extents), corrected by onLayout.
  const headExtent = tokens.fontTitleSize * 1.45;
  const titleExtent = tokens.fontMenuTitleSize * 1.2 + tokens.spaceS;
  const [canvasHeight, setCanvasHeight] = useState(() =>
    Math.max(120, topBlockHeight - headExtent - titleExtent));
  const mapWidth = Math.max(1, Math.floor(Math.min(canvasWidth, canvasHeight)));
  return (
    <ScreenSurface testID="screen-Menu" style={[styles.screen, { backgroundColor: palette.colorPaper, paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }]}>
      <View
        accessibilityElementsHidden={needsOnboarding}
        importantForAccessibility={needsOnboarding ? "no-hide-descendants" : "auto"}
        pointerEvents={needsOnboarding ? "none" : "auto"}
        style={styles.screen}
        testID="menu-background"
      >
        <View style={[styles.top, { height: topBlockHeight }]}>
          <View style={styles.header}>
            <ScaledText accessibilityRole="header" style={[styles.brand, { color: palette.colorAccent }]}>{uiStrings(locale).myKudy}</ScaledText>
            <View style={styles.headRight}>
              <ScaledText style={[styles.city, { color: palette.colorMuted }]}>{uiStrings(locale).cityName}</ScaledText>
              <WalkButton walk={services.walk} locale={locale} iconOnly />
            </View>
          </View>
          <ScaledText accessibilityRole="header" style={themedStyles.menuDisplayTitle}>{uiStrings(locale).whereToToday}</ScaledText>
          <View
            testID="menu-map-block"
            style={styles.canvas}
            onLayout={event => {
              const next = Math.floor(event.nativeEvent.layout.height);
              if (Math.abs(next - canvasHeight) > 1) setCanvasHeight(next);
            }}
          >
            <HomeMapMenu key={`${cityMenuConfig.mapVersion}:${visit}`} width={mapWidth} locale={locale} ambientVisible={focused && !needsOnboarding} onRevealed={() => setRevealedVisit(visit)} onSelect={id => {
              const entry = cityMenuConfig.items.find(item => item.id === id);
              if (entry?.destination) router.push(entry.destination);
            }} />
          </View>
        </View>
        <View style={styles.rest} testID="menu-rest">
          <CityPanorama testID="menu-panorama" lit={revealedVisit === visit} />
        </View>
        <AdContainer loaded={false} testID="menu-ad" />
      </View>
      {/* The dragon overlay plays over the assembled screen only when a
          reaction is triggered; idle it renders nothing. The screen holds
          the sampling clock and hands the frame time down. */}
      <DragonOverlayMount store={dragonOverlayStore} locale={locale} now={dragonNow} />
      {needsOnboarding ? <LanguageOnboardingSheet uiLocale={services.uiLocale} /> : null}
      {process.env.EXPO_PUBLIC_DEMO_MODE === "1" && !needsOnboarding ? <DragonDemoTriggers locale={locale} topInset={insets.top} /> : null}
    </ScreenSurface>
  );
}

// The demo trigger row (EXPO_PUBLIC_DEMO_MODE builds only): the explicit way
// to call each NAMED animation while nothing in production calls them yet —
// the future events are named in the controller (the secret chain waits for
// the B10 secret-points decision). The four scene names are the accepted
// mockup's choice-button words; the fifth is the anatomy check (head without
// paws — the chin stays solid). The row floats over the heading and lets
// taps pass between its buttons (pointerEvents box-none).
const DEMO_TRIGGERS: readonly { readonly kind: DragonReactionKind | "head-only"; readonly labelKey: "demoInvite" | "demoCurious" | "demoCheer" | "demoSecret" | "demoHeadOnly" }[] = [
  { kind: "invite", labelKey: "demoInvite" },
  { kind: "curious", labelKey: "demoCurious" },
  { kind: "cheer", labelKey: "demoCheer" },
  { kind: "secret", labelKey: "demoSecret" },
  { kind: "head-only", labelKey: "demoHeadOnly" },
];

function DragonDemoTriggers({ locale, topInset }: { locale: string; topInset: number }) {
  const words = dragonStrings(locale);
  return (
    <View pointerEvents="box-none" style={[styles.demoTriggers, { top: topInset + 52 }]} testID="dragon-demo-triggers">
      {DEMO_TRIGGERS.map((trigger) => (
        <PressableSurface
          key={trigger.kind}
          accessibilityRole="button"
          accessibilityLabel={words[trigger.labelKey]}
          onPress={() =>
            trigger.kind === "head-only"
              ? showDragonReaction("invite", { paws: false })
              : trigger.kind === "invite"
                ? showDragonInvite()
                : trigger.kind === "curious"
                  ? showDragonCurious()
                  : trigger.kind === "cheer"
                    ? showDragonCheer()
                    : showDragonSecret()
          }
          style={styles.demoTrigger}
          testID={`btn-dragon-demo-${trigger.kind}`}
        >
          <ScaledText style={styles.demoTriggerText}>{words[trigger.labelKey]}</ScaledText>
        </PressableSurface>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  top: { minHeight: 0 },
  // Mockup .menu-head: min-height 48, 16/16 padding; .brand 22 semibold,
  // −0.02em; .city 13 muted on the right before the walk button.
  header: { flexDirection: "row", alignItems: "center", minHeight: 48, paddingLeft: tokens.spaceL, paddingRight: tokens.spaceM, gap: tokens.spaceS },
  headRight: { marginLeft: "auto", flexDirection: "row", alignItems: "center", gap: tokens.spaceS },
  brand: { fontFamily: tokens.fontFamilyUiStrong, fontSize: 22, letterSpacing: -0.4 },
  city: { fontSize: 13 },
  canvas: { flex: 1, minHeight: 0, alignItems: "center", justifyContent: "center" },
  rest: { flex: 1, minHeight: 0, justifyContent: "flex-end", overflow: "hidden" },
  // The demo trigger pills (EXPO_PUBLIC_DEMO_MODE only): they float over the
  // heading strip, taps pass between them to the screen below.
  demoTriggers: { position: "absolute", left: 12, right: 12, flexDirection: "row", flexWrap: "wrap", gap: 6, zIndex: 20 },
  demoTrigger: { borderRadius: 999, borderWidth: 1, borderColor: tokens.colorLine, backgroundColor: "rgba(250,247,242,0.92)", paddingHorizontal: 10, paddingVertical: 5 },
  demoTriggerText: { color: tokens.colorInk, fontSize: 12 },
});
