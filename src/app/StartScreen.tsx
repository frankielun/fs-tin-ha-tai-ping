import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Difficulty, MatchMode } from "../engine/index";
import type { MatchSettings } from "./match-settings";
import { t } from "./tokens";

const MODES: readonly { mode: MatchMode; label: string; detail: string }[] = [
  { mode: "vsAi", label: "單人對戰（AI 對手）", detail: "對電腦：簡單／標準" },
  { mode: "passAndPlay", label: "兩人同機對戰", detail: "輪流出招，對手唔會見到你揀咗乜" },
];

const DIFFICULTIES: readonly { difficulty: Difficulty; label: string }[] = [
  { difficulty: "easy", label: "簡單" },
  { difficulty: "standard", label: "標準" },
];

/**
 * Start screen (ticket 08 mode rows, ticket 09 difficulty/rules/start):
 * the selection here persists into the match and the rematch.
 */
export function StartScreen({ onStart, onRules }: {
  onStart: (settings: MatchSettings) => void;
  onRules: () => void;
}) {
  const [mode, setMode] = useState<MatchMode>("vsAi");
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");

  return (
    <View style={styles.root}>
      <View style={styles.panel} testID="start-screen">
        <Text style={styles.title}>天下太平</Text>
        <Text style={styles.subtitle}>包剪揼 · 起樓 · 開火</Text>
        <View style={styles.options}>
          {MODES.map(({ mode: candidate, label }) => (
            <Pressable
              key={candidate}
              testID={`mode-${candidate === "vsAi" ? "vsai" : "passandplay"}`}
              accessibilityRole="button"
              accessibilityLabel={candidate === "vsAi" ? "單人對戰 AI" : "兩人同機對戰"}
              accessibilityState={{ selected: mode === candidate }}
              onPress={() => setMode(candidate)}
              style={({ pressed }) => [
                styles.option,
                mode === candidate && styles.optionSelected,
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.optionText, mode === candidate && styles.optionTextSelected]}>{label}</Text>
            </Pressable>
          ))}
        </View>
        {mode === "vsAi" ? (
          <View style={styles.difficultyRow}>
            <Text style={styles.difficultyCaption}>難度</Text>
            {DIFFICULTIES.map(({ difficulty: candidate, label }) => (
              <Pressable
                key={candidate}
                testID={`difficulty-${candidate}`}
                accessibilityRole="button"
                accessibilityLabel={`AI 難度${label}`}
                accessibilityState={{ selected: difficulty === candidate }}
                onPress={() => setDifficulty(candidate)}
                style={({ pressed }) => [
                  styles.difficultyButton,
                  difficulty === candidate && styles.optionSelected,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.optionText, difficulty === candidate && styles.optionTextSelected]}>{label}</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <Text style={styles.caption}>兩人同機：輪流出招，對手唔會見到你揀咗乜</Text>
        )}
        <Pressable
          testID="start-match"
          accessibilityRole="button"
          accessibilityLabel="開始對局"
          onPress={() => onStart({ mode, difficulty: mode === "vsAi" ? difficulty : null })}
          style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
        >
          <Text style={styles.primaryButtonText}>開始對局</Text>
        </Pressable>
        <Pressable
          testID="open-rules"
          accessibilityRole="button"
          accessibilityLabel="睇遊戲規則"
          onPress={onRules}
          style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
        >
          <Text style={styles.secondaryButtonText}>遊戲規則</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: t.color.sky, alignItems: "center", justifyContent: "center" },
  panel: {
    width: "86%",
    alignItems: "center",
    padding: t.space.s6,
    borderRadius: t.radius.panel,
    backgroundColor: t.color.panel,
    gap: t.space.s3,
  },
  title: { color: t.color.text, fontSize: t.font.title, fontWeight: "800", letterSpacing: 5 },
  subtitle: { color: t.color.muted, fontSize: t.font.caption, marginBottom: t.space.s2 },
  options: { alignSelf: "stretch", gap: t.space.s2 },
  option: {
    minHeight: t.size.actionButton,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: t.radius.button,
    borderWidth: 2,
    borderColor: "transparent",
    backgroundColor: t.color.panel,
  },
  optionSelected: { borderColor: t.color.accent },
  optionText: { color: t.color.muted, fontSize: t.font.button, fontWeight: "700" },
  optionTextSelected: { color: t.color.text },
  difficultyRow: { flexDirection: "row", alignItems: "center", gap: t.space.s2 },
  difficultyCaption: { color: t.color.muted, fontSize: t.font.caption },
  difficultyButton: {
    minWidth: 88,
    minHeight: t.size.actionButton,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: t.radius.button,
    borderWidth: 2,
    borderColor: "transparent",
    backgroundColor: t.color.panel,
  },
  caption: { color: t.color.muted, fontSize: t.font.caption, textAlign: "center" },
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
