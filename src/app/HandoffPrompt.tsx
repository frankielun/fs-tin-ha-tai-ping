import { Pressable, StyleSheet, Text, View } from "react-native";
import type { PlayerId } from "../engine/index";
import { t } from "./tokens";

export function playerName(playerId: PlayerId): string {
  return playerId === "player1" ? "紅方" : "藍方";
}

export function playerColor(playerId: PlayerId): string {
  return playerId === "player1" ? t.color.player1 : t.color.player2;
}

/**
 * The privacy gate between turns: names whose turn it is and asks the other
 * player to look away before the private blind select screen opens.
 */
export function HandoffPrompt({ throwPlayer, onBegin }: {
  throwPlayer: PlayerId;
  onBegin: () => void;
}) {
  const name = playerName(throwPlayer);
  return (
    <View testID="handoff-prompt" style={styles.root}>
      <Text style={styles.title}>交機時間</Text>
      <Text accessibilityLiveRegion="polite" style={styles.body}>
        請將手機交俾{name}，{name === "紅方" ? "藍方" : "紅方"}唔好望住揀招過程
      </Text>
      <Pressable
        testID={`handoff-${throwPlayer}`}
        accessibilityRole="button"
        accessibilityLabel={`${name}開始揀招`}
        onPress={onBegin}
        style={({ pressed }) => [styles.button, { backgroundColor: playerColor(throwPlayer) }, pressed && styles.pressed]}
      >
        <Text style={styles.buttonText}>{name}開始揀招</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignSelf: "stretch", alignItems: "center" },
  title: { color: t.color.accent, fontSize: t.font.outcome, fontWeight: "800" },
  body: {
    color: t.color.muted,
    fontSize: t.font.body,
    textAlign: "center",
    marginTop: t.space.s2,
    marginBottom: t.space.s3,
  },
  button: {
    minWidth: 220,
    minHeight: t.size.actionButton,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: t.space.s4,
    paddingVertical: t.space.s3,
    borderRadius: t.radius.button,
  },
  pressed: { opacity: t.opacity.pressed },
  buttonText: { color: t.color.sky, fontSize: t.font.button, fontWeight: "800" },
});
