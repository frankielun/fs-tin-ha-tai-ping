import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Action, PublicGameSnapshot } from "../engine/index";
import { projectActionMenu } from "./action-menu";
import { t } from "./tokens";

export function ActionMenu({ snapshot, heading, onChoose, onFire }: {
  snapshot: PublicGameSnapshot;
  /** Optional turn label used by pass-and-play to name the acting player. */
  heading?: string | undefined;
  onChoose: (action: Action) => void;
  onFire: () => void;
}) {
  const menu = projectActionMenu(snapshot);

  return (
    <View testID="action-menu" style={styles.root}>
      <Text style={styles.title}>{heading ?? "你贏咗呢鋪！揀一項行動"}</Text>
      <View style={styles.actions}>
        {menu.items.map(({ action, label }) => (
          <Pressable
            key={action}
            testID={`action-${action}`}
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={() => onChoose(action)}
            style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
          >
            <Text style={styles.buttonText}>{label}</Text>
          </Pressable>
        ))}
        {menu.showFireHint ? (
          <Pressable
            testID={menu.canFire ? "action-fire" : "fire-hint"}
            accessibilityRole="button"
            accessibilityLabel={menu.canFire ? "開火" : "暫無合法開火目標"}
            accessibilityState={{ disabled: !menu.canFire }}
            disabled={!menu.canFire}
            onPress={onFire}
            style={({ pressed }) => [styles.button, !menu.canFire && styles.buttonDisabled, pressed && styles.buttonPressed]}
          >
            <Text style={styles.buttonText}>{menu.canFire ? "開火" : "暫無合法開火目標"}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignSelf: "stretch", alignItems: "center" },
  title: {
    color: t.color.accent,
    fontSize: t.font.outcome,
    fontWeight: "800",
    marginBottom: t.space.s3,
    textAlign: "center",
  },
  actions: { alignSelf: "stretch", gap: t.space.s2 },
  button: {
    minHeight: t.size.actionButton,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: t.space.s4,
    paddingVertical: t.space.s2,
    borderRadius: t.radius.button,
    backgroundColor: t.color.accent,
  },
  buttonPressed: { opacity: t.opacity.pressed },
  buttonDisabled: { opacity: t.opacity.disabled },
  buttonText: { color: t.color.sky, fontSize: t.font.button, fontWeight: "800" },
});
