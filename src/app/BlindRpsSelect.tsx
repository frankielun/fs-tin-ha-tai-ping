import { Pressable, StyleSheet, Text, View } from "react-native";
import type { PlayerId, RpsChoice } from "../engine/index";
import type { BlindSlot } from "./blind-select";
import { playerName } from "./HandoffPrompt";
import { RPS_LABELS } from "../scene/rps";
import { t } from "./tokens";

/**
 * The private moment of the incoming player. Buttons are identical by
 * design — a watcher cannot decode a tap without the per-hand-off mapping,
 * and the mapping is only shown after the hand-off prompt asked the
 * opponent to look away. The chosen throw is never displayed; it is sent
 * to the engine redacted and revealed with the opponent's throw.
 */
export function BlindRpsSelect({ throwPlayer, slots, onSubmit }: {
  throwPlayer: PlayerId;
  slots: readonly BlindSlot[];
  onSubmit: (choice: RpsChoice) => void;
}) {
  const name = playerName(throwPlayer);
  return (
    <View testID="blind-select" style={styles.root}>
      <Text style={[styles.title, { color: throwPlayer === "player1" ? t.color.player1 : t.color.player2 }]}>
        {name}揀招
      </Text>
      <Text testID="blind-mapping" style={styles.mapping}>
        今鋪暗號：{slots.map((slot) => `${slot.symbol}＝${RPS_LABELS[slot.choice]}`).join("　")}
      </Text>
      <View style={styles.slots}>
        {slots.map((slot, index) => (
          <Pressable
            key={slot.symbol}
            testID={`blind-${index}`}
            accessibilityRole="button"
            accessibilityLabel={`${name}揀第 ${index + 1} 個暗號`}
            onPress={() => onSubmit(slot.choice)}
            style={({ pressed }) => [styles.slot, pressed && styles.slotPressed]}
          >
            <Text style={styles.slotText}>{slot.symbol}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.caption}>揀完即刻入機，出咗嘅招到揭盅先見</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignSelf: "stretch", alignItems: "center" },
  title: { fontSize: t.font.outcome, fontWeight: "800" },
  mapping: {
    color: t.color.muted,
    fontSize: t.font.body,
    textAlign: "center",
    marginTop: t.space.s2,
    marginBottom: t.space.s3,
  },
  slots: { flexDirection: "row", gap: t.space.s3, alignSelf: "stretch" },
  slot: {
    flex: 1,
    minHeight: t.size.rpsButton,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: t.radius.button,
    backgroundColor: t.color.accent,
  },
  slotPressed: { opacity: t.opacity.pressed },
  slotText: { color: t.color.sky, fontSize: t.font.rps, fontWeight: "800" },
  caption: { color: t.color.muted, fontSize: t.font.caption, marginTop: t.space.s3, textAlign: "center" },
});
