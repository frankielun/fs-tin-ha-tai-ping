# 10: Sound effects + juice polish pass

**What to build:** The MVP SFX set — RPS throw, cannon fire, shield
shatter, victory/defeat stings — plus a juice tuning pass (hit-stop,
camera shake intensity, particle density) with no gameplay rule changes.

**Blocked by:** 07 — 射靶 fire minigame + 3D cannon destruction

**Status:** PASS (device-verified 2026-12-01, fs-pm graded)

- [x] SFX trigger on: RPS throw, cannon fire, shield/target shatter,
      victory/defeat
- [x] Audio respects the device mute switch; no music (expo-audio,
      playsInSilentMode false, singleton players at 0.55 volume)
- [x] Juice pass tunes existing animations only — no engine rule or
      damage changes (presentation-only; src/engine + src/ai untouched)
- [x] Sounds are short, unobtrusive, and mixed below SFX-comfort levels

## Evidence (graded by fs-pm)

- vitest 15 files / 71 tests pass; `tsc --noEmit` clean (re-run by fs-pm).
- Device: full pass-and-play match (round 2 → victory overlay) with
  `[SFX]` play logs — 36 cannonFire / 22 rpsThrow / 7 shatter / 1 victory;
  summary in `.scratch/mvp/evidence/ticket-10/sfx-logcat-summary.txt`
  (evidence dir is gitignored by policy; screenshots non-blank per pixel stats).
- Assets: `assets/sfx/` 5 synthesized WAVs (136 KiB total), deterministic
  generator at `scripts/gen-sfx.mjs`; cue map + tests in
  `src/app/sfx-cues.ts`.
- Juice: hit-stop 60ms (hit) / 90ms (center), shake retuned per quality,
  shield bursts 48 debris (hard pool 192 intact) in `src/scene/FireEffects.tsx`.
- Bonus: fixed a cannonFire double-play (cue fired from two layers).
- Screenshots are gitignored evidence; grading used pixel-stat spot checks.
