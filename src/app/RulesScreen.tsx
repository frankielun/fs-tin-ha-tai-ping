import { Pressable, StyleSheet, Text, View } from "react-native";
import { t } from "./tokens";

const RULES: readonly { heading: string; body: string }[] = [
  {
    heading: "起樓順序",
    body: "贏一鋪包剪揼做一件嘢：寫字「天下太平」→ 插旗（3 支）→ 加保護罩（5 層）→ 起大炮／戰機（3 件）。",
  },
  {
    heading: "射靶",
    body: "有武器先開得火。揀武器同目標，準星掃到靶心按開火：射中靶心 1 分傷害、正中紅心 2 分、射失 0 分，多出嘅傷害會打落下一件。",
  },
  {
    heading: "勝負",
    body: "對手嘅 字、旗、保護罩 全部被打爛，你就贏出。輸咗唔使驚：贏一鋪可以修復最早爛咗嘅一件。",
  },
];

/** One-screen 繁中 recap — no scrolling, readable in 30 seconds. */
export function RulesScreen({ onBack }: { onBack: () => void }) {
  return (
    <View style={styles.root}>
      <View style={styles.panel} testID="rules-screen">
        <Text style={styles.title}>遊戲規則</Text>
        {RULES.map(({ heading, body }) => (
          <View key={heading} style={styles.section}>
            <Text style={styles.heading}>{heading}</Text>
            <Text style={styles.body}>{body}</Text>
          </View>
        ))}
        <Pressable
          testID="rules-back"
          accessibilityRole="button"
          accessibilityLabel="返回主選單"
          onPress={onBack}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        >
          <Text style={styles.buttonText}>返主選單</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: t.color.sky, alignItems: "center", justifyContent: "center" },
  panel: {
    width: "88%",
    alignItems: "stretch",
    padding: t.space.s6,
    borderRadius: t.radius.panel,
    backgroundColor: t.color.panel,
    gap: t.space.s3,
  },
  title: {
    color: t.color.text,
    fontSize: t.font.title,
    fontWeight: "800",
    letterSpacing: 5,
    textAlign: "center",
    marginBottom: t.space.s2,
  },
  section: { alignSelf: "stretch", gap: t.space.s2 },
  heading: { color: t.color.accent, fontSize: t.font.body, fontWeight: "800" },
  body: { color: t.color.muted, fontSize: t.font.body, lineHeight: 20 },
  button: {
    minHeight: t.size.actionButton,
    alignItems: "center",
    justifyContent: "center",
    marginTop: t.space.s2,
    borderRadius: t.radius.button,
    backgroundColor: t.color.accent,
  },
  buttonText: { color: t.color.sky, fontSize: t.font.button, fontWeight: "800" },
  pressed: { opacity: t.opacity.pressed },
});
