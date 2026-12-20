// G16.03 (issue #74) — the voluntary private rating form route (the G06.08
// prototype's feedback-form surface): one route serves both questions — the
// guide's whole experience and the place's physical worth (20 §7). The
// target arrives bound in the route params (the ended session's pinned
// version/locale or the opened place card's content identity) and is never
// re-read from a catalog here; the form opens without a preselected star,
// the Send is the one explicit action beside the versioned disclosure, and
// the delivery line keeps the §5.4 distinction the person must see (saved on
// the device is not sent). State rendering only: every decision lives in the
// feedback controller (19 §4.2).
import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, type ComponentRef } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import InfoIcon from "lucide-react-native/icons/info";
import StarIcon from "lucide-react-native/icons/star";

import {
  feedbackDeliveryWord,
  feedbackErrorWord,
  feedbackStrings,
  reasonsFor,
  useFeedbackState,
} from "../controllers/useFeedbackController";
import { useServices, useUiLocale } from "./_layout";
import { ScreenHeader, ScreenHeaderAction } from "../components/screen-header";
import { CanonIcon } from "../components/canon-icon";
import { darkTokens, tokens, type ThemeTokens } from "../components/design-tokens";
import { useThemeStyles, useThemeTokens } from "../components/theme";
import { PressableSurface } from "../components/pressable-surface";
import { ScaledText } from "../components/scaled-text";
import { useScreenStyles } from "../components/screen-styles";
import { uiStrings } from "../components/ui-strings";
import { ScreenSurface } from "../components/screen-surface";

const createStyles = (palette: ThemeTokens) => StyleSheet.create({
  hint: {
    color: palette.colorMuted,
    fontFamily: palette.fontFamilyUi,
    fontSize: palette.fontBaseSize,
    marginBottom: palette.spaceM,
  },
  factsLine: {
    color: palette.colorMuted,
    fontFamily: palette.fontFamilyUi,
    fontSize: 12,
    marginBottom: palette.spaceM,
  },
  delivery: {
    color: palette.colorInk,
    fontFamily: palette.fontFamilyUiStrong,
    fontSize: palette.fontBaseSize,
    fontWeight: palette.fontWeightStrong,
    marginBottom: palette.spaceM,
  },
  diagnostic: {
    color: palette.colorMuted,
    fontFamily: palette.fontFamilyUi,
    fontSize: 12,
    marginBottom: palette.spaceM,
  },
  reasonsHeader: {
    alignItems: "baseline",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: palette.spaceS,
  },
  reasonCount: {
    color: palette.colorMuted,
    fontFamily: palette.fontFamilyUiStrong,
    fontSize: 12,
    fontWeight: palette.fontWeightStrong,
  },
  section: {
    color: palette.colorMuted,
    fontFamily: palette.fontFamilyUiStrong,
    fontSize: palette.fontBaseSize,
    fontWeight: palette.fontWeightStrong,
    marginBottom: palette.spaceS,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: palette.spaceS,
    marginBottom: palette.spaceM,
  },
  starRow: {
    flexDirection: "row",
    marginBottom: palette.spaceM,
  },
  starTarget: {
    alignItems: "center",
    justifyContent: "center",
    width: 48,
    height: 48,
  },
  chip: {
    borderColor: palette.colorLine,
    borderRadius: palette.radiusBase,
    borderWidth: 1,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: palette.spaceM,
    paddingVertical: palette.spaceS,
  },
  chipSelected: {
    borderColor: palette.colorAccent,
  },
  chipLabel: {
    color: palette.colorMuted,
    fontFamily: palette.fontFamilyUi,
    fontSize: palette.fontBaseSize,
  },
  chipLabelSelected: {
    color: palette.colorAccent,
    fontFamily: palette.fontFamilyUiStrong,
    fontWeight: palette.fontWeightStrong,
  },
  action: {
    alignSelf: "flex-start",
    backgroundColor: palette.colorAccent,
    borderRadius: palette.radiusBase,
    marginBottom: palette.spaceS,
    marginTop: palette.spaceM,
    paddingHorizontal: palette.spaceL,
    paddingVertical: palette.spaceM,
  },
  actionLabel: {
    color: palette.colorAccentInk,
    fontFamily: palette.fontFamilyUiStrong,
    fontSize: palette.fontBaseSize,
    fontWeight: palette.fontWeightStrong,
  },
  quietAction: {
    alignSelf: "flex-start",
    backgroundColor: palette.colorCard,
    borderColor: palette.colorLine,
    borderRadius: palette.radiusBase,
    borderWidth: 1,
    marginBottom: palette.spaceS,
    paddingHorizontal: palette.spaceM,
    paddingVertical: palette.spaceS,
  },
  quietLabel: {
    color: palette.colorInk,
    fontFamily: palette.fontFamilyUiStrong,
    fontSize: palette.fontBaseSize,
    fontWeight: palette.fontWeightStrong,
  },
});
const lightStyles = createStyles(tokens);
const darkStyles = createStyles(darkTokens);

export default function FeedbackForm() {
  const screenStyles = useScreenStyles();
  const styles = useThemeStyles(lightStyles, darkStyles);
  const palette = useThemeTokens();
  const params = useLocalSearchParams<{
    kind?: string;
    id?: string;
    version?: string;
    locale?: string;
  }>();
  const services = useServices();
  // G14.04.d (16_delivery_backlog.md — G14.04.d): the words read the switchable display locale —
  // a switch re-renders them in place. The rated target's content locale is
  // a different fact (the facts line) and never follows this switch.
  const uiLocale = useUiLocale();
  const strings = feedbackStrings(uiLocale);
  const chrome = uiStrings(uiLocale);
  const feedback = services.feedback?.controller ?? null;
  const state = useFeedbackState(feedback);
  const form = state?.form ?? { kind: "closed" };

  // The route params arrive as a fresh object per render — the memo keys on
  // the primitive values, so the parse below runs per real param change,
  // not per render (an unkeyed memo here re-opened the form forever).
  const paramsKey = `${typeof params.kind === "string" ? params.kind : ""}|${typeof params.id === "string" ? params.id : ""}|${
    typeof params.version === "string" ? params.version : ""
  }|${typeof params.locale === "string" ? params.locale : ""}`;
  // The route's target params are untrusted input: the controller's
  // parseTarget runs the repository's closed patterns (kind, id, version,
  // locale) — a failing triple renders the honest incomplete-link state,
  // never a guess (implementation-rules 14). Pure per render.
  const target = useMemo(
    () => (feedback !== null ? feedback.getState().parseTarget(params) : null),
    [feedback, paramsKey],
  );
  useEffect(() => {
    if (feedback === null || target === null) return;
    feedback.getState().openForm(target);
    return () => feedback.getState().closeForm();
  }, [feedback, target]);

  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const disclosureY = useRef(0);
  const open = feedback !== null && target !== null && form.kind === "open" ? form : null;
  return (
    <ScreenSurface style={[screenStyles.screen, { paddingTop: insets.top + tokens.spaceL, paddingBottom: insets.bottom + tokens.spaceL }]} testID="screen-Feedback">
      <ScreenHeader title={open ? (open.target.kind === "guide" ? strings.inviteRate : strings.ratePlace) : strings.unavailable} locale={uiLocale} backTestID="btn-feedback-back" walk={services.walk} right={open ? <ScreenHeaderAction glyph={InfoIcon} label={strings.disclosureTitle} onPress={() => scroll.current?.scrollTo({ y: disclosureY.current, animated: true })} testID="btn-feedback-info" /> : undefined} />
      {feedback === null ? (
        <ScaledText style={styles.hint} testID="feedback-unavailable">
          {strings.unavailable}
        </ScaledText>
      ) : target === null ? (
        <ScaledText style={styles.hint} testID="feedback-invalid">
          {strings.invalidTarget}
        </ScaledText>
      ) : open === null ? null : (
        <ScrollView ref={scroll} testID="scroll-feedback">
          <ScaledText style={screenStyles.title} testID="feedback-title">
            {open.target.kind === "guide" ? strings.formTitleGuide : strings.formTitlePlace}
          </ScaledText>
          <ScaledText style={styles.factsLine} testID="feedback-target-line">
            {strings.targetLine(open.target.locale, open.target.version)}
          </ScaledText>
          {/* The honest delivery state of `21` §5.4 — saved on the device is
              a different line from sent, a queued delete says so. */}
          {open.delivery.kind !== "none" ? (
            <ScaledText style={styles.delivery} testID="feedback-delivery">
              {feedbackDeliveryWord(open.delivery, strings)}
            </ScaledText>
          ) : null}
          {open.error !== null ? (
            <ScaledText style={styles.diagnostic} testID="feedback-error">
              {feedbackErrorWord(open.error, strings)}
            </ScaledText>
          ) : null}
          <ScaledText style={styles.hint}>{strings.scaleHint}</ScaledText>
          {/* The owner verdict B (2026-11-02): the rating is five stars with
              no visible digits — the digit rides the localized accessible
              name (starLabel) and the unchanged score payload. The fill
              paints the 1…N range (shape, not color alone); 24 is the Lucide
              base glyph size — the 16px body default reads as text. */}
          <View style={styles.starRow}>
            {[1, 2, 3, 4, 5].map((value) => {
              const selected = open.score === value;
              const filled = open.score !== null && value <= open.score;
              return (
                <PressableSurface
                  key={value}
                  accessibilityRole="button"
                  accessibilityLabel={strings.starLabel(value)}
                  accessibilityState={{ selected, disabled: open.busy }}
                  disabled={open.busy}
                  onPress={() => feedback?.getState().setScore(value)}
                  style={styles.starTarget}
                  testID={`feedback-star-${value}`}
                >
                  <CanonIcon
                    glyph={StarIcon}
                    label={strings.starLabel(value)}
                    size={24}
                    color={filled ? palette.colorAccent : palette.colorMuted}
                    fill={filled ? palette.colorAccent : "none"}
                    testID={`feedback-star-icon-${value}`}
                  />
                </PressableSurface>
              );
            })}
          </View>
          <View style={styles.reasonsHeader}>
            <ScaledText style={[styles.section, { marginBottom: 0 }]}>{strings.reasonsTitle}</ScaledText>
            <ScaledText style={styles.reasonCount} testID="feedback-reasons-count">{`${open.reasons.length} / 3`}</ScaledText>
          </View>
          <View style={styles.chipRow}>
            {reasonsFor(open.target.kind).map((code) => {
              const selected = open.reasons.includes(code);
              const full = open.reasons.length >= 3 && !selected;
              return (
                <PressableSurface
                  key={code}
                  accessibilityRole="button"
                  accessibilityLabel={strings.reasonText[code] ?? code}
                  accessibilityState={{ selected, disabled: open.busy || full }}
                  disabled={open.busy || full}
                  onPress={() => feedback?.getState().toggleReason(code)}
                  style={[styles.chip, selected ? styles.chipSelected : null]}
                  testID={`feedback-reason-${code}`}
                >
                  <ScaledText style={[styles.chipLabel, selected ? styles.chipLabelSelected : null]}>
                    {strings.reasonText[code] ?? code}
                  </ScaledText>
                </PressableSurface>
              );
            })}
          </View>
          {/* The versioned purpose disclosure (21 §6): who sees the rating,
              that it is never public, and the analytics separation — the Send
              below is the one explicit action the disclosure belongs to. */}
          <ScaledText style={styles.section} testID="feedback-disclosure" onLayout={(event) => { disclosureY.current = event.nativeEvent.layout.y; }}>
            {strings.disclosureTitle}
          </ScaledText>
          <ScaledText style={styles.hint} testID="feedback-disclosure-body">
            {strings.disclosureBody}
          </ScaledText>
          <ScaledText style={styles.hint} testID="feedback-disclosure-analytics">
            {strings.disclosureAnalytics}
          </ScaledText>
          {open.delivery.kind === "conflict" ? (
            <PressableSurface
              accessibilityRole="button"
              accessibilityLabel={strings.resolveConflict}
              disabled={open.busy}
              onPress={() => void feedback?.getState().resolveConflict()}
              style={styles.quietAction}
              testID="btn-feedback-resolve"
            >
              <ScaledText style={styles.quietLabel}>{strings.resolveConflict}</ScaledText>
            </PressableSurface>
          ) : null}
          {/* Send without a star stays disabled: no default value exists
              (20 §7), and the action_required reconfirmation rides the same
              explicit press (sendNow re-arms the same mutation id). */}
          <PressableSurface
            accessibilityRole="button"
            accessibilityLabel={strings.send}
            accessibilityState={{ disabled: open.score === null || open.busy }}
            disabled={open.score === null || open.busy}
            onPress={() => void feedback?.getState().send()}
            style={[styles.action, open.score === null || open.busy ? styles.quietAction : null]}
            testID="btn-feedback-send"
          >
            <ScaledText style={[styles.actionLabel, open.score === null || open.busy ? styles.chipLabel : null]}>
              {open.busy ? chrome.loading : strings.send}
            </ScaledText>
          </PressableSurface>
          {open.delivery.kind !== "none" ? (
            <PressableSurface
              accessibilityRole="button"
              accessibilityLabel={strings.deleteButton}
              disabled={open.busy}
              onPress={() => void feedback?.getState().remove()}
              style={styles.quietAction}
              testID="btn-feedback-delete"
            >
              <ScaledText style={styles.quietLabel}>{strings.deleteButton}</ScaledText>
            </PressableSurface>
          ) : null}
        </ScrollView>
      )}
    </ScreenSurface>
  );
}
