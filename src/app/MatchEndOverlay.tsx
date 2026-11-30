import { Pressable, StyleSheet, Text, View } from "react-native";
import type { PublicGameSnapshot } from "../engine/index";
import { projectMatchResult } from "./match-result";
import { t } from "./tokens";

/**
 * Full-screen end gate: shown the moment the engine snapshot reports
 * matchOver. It absorbs every touch, so no further match input is possible;
 * the only ways out are one-tap rematch or the main menu.
 */
export function MatchEndOverlay({ snapshot, onRematch, onMenu }: {
  snapshot: PublicGameSnapshot;
  onRematch?: (() => void) | undefined;
  onMenu?: (() => void) | undefined;
}) {
  const result = projectMatchResult(snapshot);
  if (result === null) return null;

  return (
    <View style={styles.backdrop} testID="match-end">
      <View style={styles.panel}>
        <Text
          accessibilityLiveRegion="assertive"
          style={[styles.title, result.tone === "lose" && styles.titleLose]}
        >
          {result.title}
        </Text>
        <Text style={styles.detail}>{result.detail}</Text>
        {onRematch === undefined ? null : (
          <Pressable
            testID="rematch-button"
            accessibilityRole="button"
            accessibilityLabel="再嚟一鋪，同樣模式同難度"
            onPress={onRematch}
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
          >
            <Text style={styles.primaryButtonText}>再嚟一鋪</Text>
          </Pressable>
        )}
        {onMenu === undefined ? null : (
          <Pressable
            testID="back-to-menu"
            accessibilityRole="button"
            accessibilityLabel="返回主選單"
            onPress={onMenu}
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
          >
            <Text style={styles.secondaryButtonText}>主選單</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(4, 14, 24, 0.78)",
  },
  panel: {
    width: "86%",
    alignItems: "center",
    padding: t.space.s6,
    borderRadius: t.radius.panel,
    backgroundColor: t.color.panel,
    gap: t.space.s3,
  },
  title: { color: t.color.accent, fontSize: 34, fontWeight: "800", letterSpacing: 3 },
  titleLose: { color: t.color.muted },
  detail: { color: t.color.muted, fontSize: t.font.body, textAlign: "center" },
  primaryButton: {
    alignSelf: "stretch",
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: t.radius.button,
    backgroundColor: t.color.accent,
  },
  primaryButtonText: { color: t.color.sky, fontSize: t.font.button, fontWeight: "800" },
  secondaryButton: {
    alignSelf: "stretch",
    minHeight: t.size.actionButton,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: t.radius.button,
    borderWidth: 1,
    borderColor: t.color.muted,
  },
  secondaryButtonText: { color: t.color.muted, fontSize: t.font.button, fontWeight: "700" },
  pressed: { opacity: t.opacity.pressed },
});
