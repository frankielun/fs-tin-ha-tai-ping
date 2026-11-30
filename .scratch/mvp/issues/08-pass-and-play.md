# 08: Pass-and-play (兩人同機)

**What to build:** Two players sharing one device: a hand-off prompt
between turns with blind RPS selection so the opponent cannot see the
incoming throw — recreating the shared-desk classroom feel.

**Blocked by:** 05 — 包剪揼 interaction screen

**Status:** PASS (device-verified 2026-12-01, fs-pm graded)

- [x] Mode offers two-player same-device play from the start screen
- [x] Hand-off prompt between turns identifies whose turn it is
- [x] RPS choice is entered blind — the other player cannot see it before
      reveal (hidden select UI: randomized 甲乙丙 slot cipher per hand-off)
- [x] A full pass-and-play match completes end-to-end

## Evidence (graded by fs-pm)

- vitest 71 tests pass; `tsc --noEmit` clean (re-run by fs-pm).
- Device drive log `.scratch/mvp/evidence/pnp-drive.log`… see
  `.scratch/mvp/evidence/08/pnp-drive.log`: 107 steps, full match round 2 →
  handoff prompts → blind cipher slot selection (player1 + player2) →
  build rounds + 5 fire rounds (aim crosshair timed centerHit) →
  MatchEndOverlay MATCH_OVER.
- Screenshots (gitignored evidence dir): start/mode-select, handoff,
  blind-player1/2, action-build/fire, aim, match-over — pixel-stat spot
  checks show non-blank renders.
- Engine/`src/ai` untouched: diff review confirmed pass-and-play is routed
  through a new `PassAndPlayMatchController` that dispatches to the sole
  engine dispatcher.
