import { useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import type { HitQuality, PublicGameSnapshot } from "../engine/index";
import { t } from "../app/tokens";
import { getHitQuality } from "./quality";
import { getTargetOptions, getWeaponOptions, isFireWeapon, normalizedTargetDistance, type FireOption } from "./fire-options";
import { FIRE_TUNING_VERSION, getFireTuning } from "./tuning";

const TARGET_SIZE = 176;
const TARGET_HALF = TARGET_SIZE / 2;
const SWEEP_EXTENT = 1.18;

interface AimScreenProps {
  weapon: FireOption;
  target: FireOption;
  onFire: (quality: HitQuality) => void;
}

function AimScreen({ weapon, target, onFire }: AimScreenProps) {
  const sweep = useRef(new Animated.Value(-SWEEP_EXTENT)).current;
  const startedAt = useRef(0);
  const fired = useRef(false);
  const [disabled, setDisabled] = useState(false);
  const tuning = getFireTuning(isFireWeapon(weapon.kind) ? weapon.kind : "cannon", normalizedTargetDistance(target.kind));
  const duration = 1000 / tuning.crosshairSpeed;

  useEffect(() => {
    // No JS listener on this native-driven loop: per-frame listener events on
    // Android flood the JS thread (alongside the R3F loop) and cost frames.
    // The crosshair position at fire time is reconstructed from elapsed time.
    startedAt.current = Date.now();
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(sweep, { toValue: SWEEP_EXTENT, duration, useNativeDriver: true }),
      Animated.timing(sweep, { toValue: -SWEEP_EXTENT, duration, useNativeDriver: true }),
    ]));
    animation.start();
    return () => {
      animation.stop();
    };
  }, [sweep, duration]);

  const fire = () => {
    if (fired.current) return;
    fired.current = true;
    sweep.stopAnimation();
    setDisabled(true);
    // Reconstruct the triangle-wave sweep position from elapsed time (2 phases).
    const elapsed = ((Date.now() - startedAt.current) % (2 * duration)) / duration;
    const position = elapsed <= 1
      ? -SWEEP_EXTENT + 2 * SWEEP_EXTENT * elapsed
      : SWEEP_EXTENT - 2 * SWEEP_EXTENT * (elapsed - 1);
    onFire(getHitQuality({ x: position, y: position }, tuning));
  };

  return (
    <View style={styles.aimRoot}>
      <Text style={styles.title}>射靶：{weapon.label} → {target.label}</Text>
      <View testID="fire-target" style={styles.target}>
        <View style={[styles.ring, {
          width: tuning.bullseyeRadius * TARGET_SIZE,
          height: tuning.bullseyeRadius * TARGET_SIZE,
          borderRadius: tuning.bullseyeRadius * TARGET_HALF,
        }]} />
        <View style={[styles.center, {
          width: tuning.centerRadius * TARGET_SIZE,
          height: tuning.centerRadius * TARGET_SIZE,
          borderRadius: tuning.centerRadius * TARGET_HALF,
        }]} />
        <Animated.View style={[styles.crosshair, { transform: [
          { translateX: sweep.interpolate({ inputRange: [-SWEEP_EXTENT, SWEEP_EXTENT], outputRange: [-TARGET_HALF, TARGET_HALF] }) },
          { translateY: sweep.interpolate({ inputRange: [-SWEEP_EXTENT, SWEEP_EXTENT], outputRange: [-TARGET_HALF, TARGET_HALF] }) },
        ] }]}>
          <View style={styles.crosshairHorizontal} />
          <View style={styles.crosshairVertical} />
        </Animated.View>
      </View>
      <Pressable
        testID="aim-fire"
        accessibilityRole="button"
        accessibilityLabel="立即開火"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={fire}
        style={({ pressed }) => [styles.fireButton, disabled && styles.disabled, pressed && styles.pressed]}
      >
        <Text style={styles.fireText}>開火！</Text>
      </Pressable>
    </View>
  );
}

export function FireController({ snapshot, onResolve, onCancel }: {
  snapshot: PublicGameSnapshot;
  onResolve: (weaponId: string, targetId: string, quality: HitQuality) => void;
  onCancel: () => void;
}) {
  const [weapon, setWeapon] = useState<FireOption | null>(null);
  const [target, setTarget] = useState<FireOption | null>(null);
  const weapons = getWeaponOptions(snapshot, snapshot.turnPlayer ?? "player1");
  const targets = getTargetOptions(snapshot);

  if (weapon !== null && target !== null) {
    return <AimScreen weapon={weapon} target={target} onFire={(quality) => onResolve(weapon.id, target.id, quality)} />;
  }

  const options = weapon === null ? weapons : targets;
  return (
    <View testID="fire-controller" style={styles.root}>
      <Text style={styles.title}>{weapon === null ? "揀武器" : "揀合法目標"}</Text>
      <Text style={styles.version}>射擊調校 {FIRE_TUNING_VERSION}</Text>
      <View style={styles.options}>
        {options.map((option) => (
          <Pressable
            key={option.id}
            testID={weapon === null ? `weapon-${option.id}` : `target-${option.id}`}
            accessibilityRole="button"
            accessibilityLabel={`${weapon === null ? "選擇武器" : "選擇目標"}${option.label}`}
            onPress={() => (weapon === null ? setWeapon(option) : setTarget(option))}
            style={({ pressed }) => [styles.option, pressed && styles.pressed]}
          >
            <Text style={styles.optionText}>{option.label}</Text>
          </Pressable>
        ))}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="取消開火" onPress={onCancel} style={styles.cancel}>
        <Text style={styles.cancelText}>取消</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignSelf: "stretch", alignItems: "center" },
  aimRoot: { alignSelf: "stretch", alignItems: "center" },
  title: { color: t.color.accent, fontSize: t.font.outcome, fontWeight: "800", textAlign: "center" },
  version: { color: t.color.muted, fontSize: t.font.caption, marginVertical: t.space.s2 },
  options: { alignSelf: "stretch", gap: t.space.s2 },
  option: {
    minHeight: t.size.actionButton,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: t.radius.button,
    backgroundColor: t.color.accent,
  },
  optionText: { color: t.color.sky, fontSize: t.font.button, fontWeight: "800" },
  target: {
    width: TARGET_SIZE,
    height: TARGET_SIZE,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: t.space.s3,
    borderWidth: 2,
    borderColor: t.color.muted,
    borderRadius: TARGET_HALF,
    backgroundColor: t.color.sky,
    overflow: "hidden",
  },
  ring: { position: "absolute", borderWidth: 3, borderColor: t.color.accent, backgroundColor: t.color.player2Dark },
  center: { position: "absolute", backgroundColor: t.color.danger },
  crosshair: { position: "absolute", width: 28, height: 28, alignItems: "center", justifyContent: "center" },
  crosshairHorizontal: { position: "absolute", width: 28, height: 2, backgroundColor: t.color.text },
  crosshairVertical: { position: "absolute", width: 2, height: 28, backgroundColor: t.color.text },
  fireButton: {
    minWidth: 180,
    minHeight: t.size.actionButton,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: t.radius.button,
    backgroundColor: t.color.danger,
  },
  fireText: { color: t.color.text, fontSize: t.font.outcome, fontWeight: "800" },
  cancel: { marginTop: t.space.s2, padding: t.space.s2 },
  cancelText: { color: t.color.muted, fontSize: t.font.body },
  disabled: { opacity: t.opacity.disabled },
  pressed: { opacity: t.opacity.pressed },
});
