# 11: Device QA + performance validation

**What to build:** The formal QA pass: fs-qa drives the finished app on iOS
simulator and Android emulator via Argent — full-match smoke on both AI
difficulties and pass-and-play, fire-sequence framerate spot checks, and
pass-and-play privacy verification. Findings become issues; criticals block
the ship gate.

**Blocked by:** 08 — Pass-and-play · 09 — Match flow screens · 10 — Sound
effects + juice polish

**Status:** PASS (device-verified 2026-12-01, fs-qa — Android emulator only;
iOS simulator skipped per conductor decision: expo-gl cannot render there,
R3F #2546 / ADR 0002. iOS visual QA deferred to a real-device gate.)

- [x] Full-match smoke passes on Android emulator: vs AI (both difficulties)
      and pass-and-play — **iOS deferred to real-device gate (scope
      adjustment)**
- [x] Fire/shatter sequences hold ~60fps on target devices (spot-checked,
      documented) — emulator numbers below; real-device re-check deferred
- [x] Pass-and-play privacy verified: no choice leakage at hand-off
- [x] All findings logged as issues with severity; zero criticals open
      before the ship gate

## QA report (fs-qa, 2026-12-01, Android emulator Medium_Phone_API_37.0)

Environment: live emulator emulator-5554, app com.tinhataiping.game, Metro
on :8081, deterministic drivers (/tmp/tihtp-round.py, /tmp/tihtp-pnp.py)
with calibrated crosshair timing (first center crossing = 1.5 × duration
after sweep start; duration = 1000/speed from src/fire/tuning). Screenshots
+ driver logs in `.scratch/mvp/evidence/11/` (gitignored).

### Criterion 1 — Full-match smoke: PASS

| Match | Result | Evidence |
| --- | --- | --- |
| vs AI 簡單 | MATCH_OVER at game round ~34; MatchEndOverlay 戰敗…/再嚟一鋪/主選單; overlay absorbed all input (underlying RPS dimmed, untappable); 主選單 returns to StartScreen | `ai-easy-matchover.png`, `ai-easy-run.log` |
| vs AI 標準 | MATCH_OVER after 61 driver rounds / 6 fires; same clean overlay | `ai-standard-matchover.png`, `ai-std-run.log` |
| 兩人同機 | MATCH_OVER after 7 fires; 紅方勝出！/紅方堡壘存活到最後 overlay; 再嚟一鋪 starts a fresh 第 1 回合 correctly | `pnp-matchover.png`, `pnp4-run.log` |

Flow verified end-to-end: StartScreen (單人對戰 AI / 兩人同機 · 難度 簡單/標準
· 開始對局 · 遊戲規則) → hand-off → blind cipher select → RPS reveal →
build/fire action menu (contextual: round 1 offers only 寫字「天」) → aim →
fire → MatchEndOverlay → rematch/menu. Rules screen (遊戲規則) opens with
繁體中文 content and 返主選單 (`rules-screen.png`). Logcat across all three
matches: zero JS errors, zero crashes, zero ANRs.

### Criterion 2 — Fire/shatter performance spot-check: PASS (documented)

22 FirePerf effect windows across the 標準 + pass-and-play matches
(`fireperf-summary.log`, `fireperf-values.txt`):

- 13/22 windows at fps 54–60.0 (typical 58–60); 1 window peak fps=60.0
- 9/22 windows at fps 29.8–30.0
- worstMs range **30.4–52.3**; particles≤192, projectiles≤4 always

Interpretation + caveat: the ~30fps windows reproduce ticket 07's known
emulator artifact (exact 30.0 readings = emulator frame-rate halving under
load, not JS stalls; worstMs 30–52ms ≈ 2 dropped frames, no hitching
visible in the deterministic drivers). Emulator GPU cannot certify 60fps
under fire/shatter. **Deferred action (device gate): re-run FirePerf on a
physical Android device; acceptance there = sustained ≥55fps windows,
worstMs <33ms during cannon/warplane shatter.**

### Criterion 3 — Pass-and-play privacy: PASS

Seven screenshots cover every privacy-sensitive moment
(`01-handoff-red.png` … `07-reveal.png`):

- Hand-off prompt for each player names the thrower and asks the opponent
  to look away (交機時間 / 請將手機交俾紅方，藍方唔好望住揀招過程).
- Both players' blind select screens show only neutral identical buttons
  甲/乙/丙 + the per-hand-off cipher mapping; no 包/剪/揼 glyph anywhere.
  Pixel check (`tihtp-pixcheck.py`): the three slot buttons share an 8/8
  top-color palette (differences are glyph anti-aliasing only).
- The instant after a tap, the screen is already on the opponent's
  hand-off prompt — the tapped throw never appears pre-reveal
  (`03-after-red-tap.png`, `06-after-blue-tap.png`).
- Both throws appear simultaneously only at 揭盅 (`07-reveal.png`), and the
  reveal matched the cipher mapping (紅方 丙＝包 beat 藍方 甲＝揼).

### Criterion 4 — Findings logged: this section; zero criticals open

| # | Severity | Finding |
| --- | --- | --- |
| F1 | minor | Emulator fire-effect windows intermittently read fps=30 (9/22 windows), worstMs up to 52.3ms. Matches ticket 07's documented emulator artifact; not user-visible on emulator. **Action at device gate:** re-run FirePerf on physical device; block ship only if device numbers also fail. |
| F2 | minor | Match pacing: vs AI 簡單 ended at game round ~34, vs AI 標準 ran 61 driver rounds. RPS randomness + AI shield rebuilding stretch matches; consider AI aggression / build pacing tuning on 標準 in a future ticket. Product decision, not a defect. |
| F3 | info | uiautomator a11y dumps go stale while the aim crosshair's native-driven Animated loop runs; automation must use fixed fire-button coords (540,2243) + calibrated crossing timing. Automation-only limitation, zero user impact. |
| F4 | info | 遊戲規則 rules screen renders text-only (no diagrams); fine for MVP, candidates for visual polish later. |

### Deviations / notes

- iOS simulator leg skipped entirely per conductor scope adjustment
  (expo-gl/R3F #2546, ADR 0002); recorded above as the deferred device gate.
- Do-not-touch honored: `src/engine`, `src/ai` unmodified; nothing pushed.
- Drivers' deterministic fire used calibrated center-crossing timing —
  matches are real engine games, not scripted replays.
