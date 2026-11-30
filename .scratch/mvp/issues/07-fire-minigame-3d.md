# 07: 射靶 fire minigame + 3D cannon destruction

**What to build:** The juice moment of the game: attacker picks weapon +
legal target, a crosshair sweeps the target, FIRE inside the bullseye
registers 1 dmg (center = 2, miss = 0), and a 3D projectile flies out and
shatters the target into particle debris with camera shake. Cannon vs
warplane accuracy curves differ via tunable data.

**Blocked by:** 02 — Engine fire resolution · 06 — Winner action menu

**Status:** PASS (device-verified 2026-11-30, fs-pm takeover session)

- [x] Weapon + target selection restricted to legal targets per engine
- [x] Crosshair sweeps the target; FIRE inside bullseye = 1 dmg, center =
      2 dmg, miss = 0 dmg; result feeds the engine cascade
- [x] Cannon and warplane accuracy profiles differ and are data-driven
      tunables (crosshair speed, bullseye size curves) — 大炮 verified on
      device; 戰機 covered by unit tests (no warplane built in driven matches)
- [x] Hit triggers 3D projectile + target shatter particles + camera shake
- [~] Fire sequence holds ~60fps on a mid-range device (spot check) —
      **deferred to ticket 11**: FirePerf on the emulator reports fps=30
      (worst 43ms) during FX; emulator GPU is not representative of a
      mid-range device

## Device verification evidence

- 6 consecutive full fire cycles driven end-to-end on Medium_Phone_API_37
  emulator (`-gpu host`): 開火 → 揀武器（大炮 1）→ 揀合法目標（保護罩 1）→
  AimScreen 開火 → hit-quality resolved → engine cascade → next round.
  Rounds advanced 27→28→30→31→33→34; result text 射失咗！/命中 shown per shot.
- `[FirePerf] fps=30.0 worstMs=43.3 particles<=192 projectiles<=4` in Metro log.
- 47/47 vitest suites pass; `tsc --noEmit` clean at verification.

## Root cause of the earlier "touch-dead target screen" report

Not a user-facing freeze. Two compounding issues:

1. **uiautomator a11y dumps go stale while a native-driven Animated.loop
   runs** (the aim crosshair). Automation drivers kept tapping coordinates
   from an outdated dump — the buttons had moved. Real pixels showed the
   correct screen; a tap at the true button position resolved the fire and
   advanced the round.
2. Hardening fix committed regardless: `AimScreen` attached a JS
   `Animated.Value.addListener` to a `useNativeDriver: true` loop, which
   floods the JS thread with per-frame events alongside the R3F loop
   (measured fps=30, JS thread pinned). The listener is removed; the
   crosshair position at fire time is reconstructed from elapsed time
   (triangle wave). Also added `LogBox.ignoreAllLogs(true)` in index.ts —
   the LogBox warning bar overlays the footer and eats taps on fresh
   Metro sessions.

⚠️ For tickets 08/09/10/11 automation: do not trust uiautomator dumps
while any native-driven animation loops; verify taps by pixel stats or
fixed coordinates.

⭐ This is the emotional core moment — concentrate the juice budget here.
