# 09: Match flow screens (win/lose, rematch, rules, mode select)

**What to build:** Complete match flow: start screen with mode + difficulty
selection (vs AI Easy/Standard, pass-and-play), victory/defeat screens at
match end, one-tap rematch with the same settings, and a one-screen 繁中
rules recap readable in 30 seconds.

**Blocked by:** 07 — 射靶 fire minigame + 3D cannon destruction

**Status:** PASS (device-verified 2026-12-01 by fs-pm — the dispatched agent
was killed overnight before finishing device checks; fs-pm re-ran them)

- [x] Start screen selects mode and AI difficulty; selection persists into
      the match
- [x] Match end shows victory/defeat immediately when the engine emits
      matchOver; no further input accepted (MatchEndOverlay over the board)
- [x] Rematch starts a fresh match with the same mode/difficulty in one tap
- [x] Rules screen in 繁體中文 covers build order, fire minigame, and win
      condition on a single screen

## Evidence (fs-pm device run, Medium_Phone_API_37 emulator)

- Start screen: 單人對戰（AI 對手）/ 兩人同機對戰, 難度 簡單/標準, 開始對局,
  遊戲規則 — all rendered.
- Rules screen: single screen 起樓順序 + 射靶 + 勝負 + 返主選單, 繁中.
- vs AI (簡單) full match driven to over: header subtitle
  「第 N 回合 · 對電腦·簡單 · 紅方在下，藍方在上」 persists; weapon select
  exercised both 大炮 1 and 戰機 1; end overlay
  「戰敗… · 你嘅堡壘被完全摧毀 · 再嚟一鋪 · 主選單」 (evidence/09/match-end-defeat.png).
- One-tap rematch: fresh 「第 1 回合 · 對電腦·簡單」 match (evidence/09/rematch-fresh-match.png).
- vitest 71 tests pass; `tsc --noEmit` clean (re-run by fs-pm).
- Screenshots in gitignored `.scratch/mvp/evidence/09/`.
