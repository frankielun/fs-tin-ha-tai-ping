# App map

## Match flow (`App.tsx` router, ticket 09)

- `App.tsx` routes `start → rules | match`. The start screen's mode + AI
  difficulty selection (`src/app/match-settings.ts`) persists into the
  match header (`對電腦·簡單/標準` or `兩人同機`) and into rematches.
- Start screen (`src/app/StartScreen.tsx`, testIDs `mode-vsai`,
  `mode-passandplay`, `difficulty-easy/standard`, `start-match`,
  `open-rules`); rules recap (`src/app/RulesScreen.tsx`) covers build
  order, fire minigame, and win condition on one screen in 繁體中文.
- When the engine snapshot reports `matchOver`, `MatchEndOverlay`
  (`src/app/match-result.ts` projects the title) renders immediately over
  everything: it absorbs all input, then offers one-tap 再嚟一鋪 (remounts
  `BattlefieldApp` with the same settings → fresh engine instance per
  ADR 0001) or 主選單. The engine itself rejects every command after
  `matchOver`.
- `src/app/VsAiMatchController.ts` takes the start-screen `difficulty`
  (default easy) and passes it to both the engine `startMatch` and the
  `AiPolicy`; pass-and-play uses `PassAndPlayMatchController`.

## Battlefield (`BattlefieldApp.tsx`)

- Portrait-only native Expo shell; player-visible copy is Traditional Chinese.
- `src/app/MatchCoordinator.ts` exclusively dispatches engine commands and exposes durable `snapshot` subscriptions plus one-shot event subscriptions.
- `src/scene/BattlefieldScene.tsx` renders both fortresses from the current engine snapshot. Red/player 1 is at the bottom; blue/player 2 is at the top.
- Active 天下太平 plaques, three flags, up to five shield layers, cannons, and warplanes are keyed by engine piece ID. Destroyed pieces disappear through `src/scene/projection.ts`.
- Warplane bobbing is cosmetic `useFrame` animation only; it does not own game state or update React per frame.

## Interactive vs-AI rounds

- The start screen launches either an easy or standard vs-AI match.
  `src/app/VsAiMatchController.ts` sends player 包/剪/揼 input and seeded AI
  decisions through `MatchCoordinator`; after an AI win it immediately
  submits the AI build/fire command.
- The three input buttons use test IDs `rps-paper`, `rps-scissors`, and `rps-rock`, with accessibility labels `出包`, `出剪`, and `出揼`.
- `rpsResolved` starts the ephemeral two-hand animation and delayed winner banner. Draws return to RPS input after the animation; a player win leaves the engine in its action phase with the ticket-06 placeholder caption.
- `src/scene/RpsHands.tsx` maps revealed choices to low-poly palm, fist, and prong meshes. Movement, pulse, and dissolve use `useFrame` plus mutable Three refs/materials only; durable pieces still reconcile solely from snapshots.

## 射靶 fire sequence

- A winner with a surviving weapon and at least one engine-provided legal target gets the **開火** button (`testID`: `action-fire`). `src/fire/FireController.tsx` then presents surviving weapon choices, exact `legalTargetIds` target choices, and the sweeping-crosshair aim screen (`aim-fire`).
- `src/fire/tuning/` is the versioned aim-feel data source (`fire-tuning-v1`): weapon + normalized target distance select crosshair speed and bullseye/center radii. Cannons are easier at close range; warplanes steady down for long-range shots.
- On the fire tap, the controller maps crosshair position only to `miss`, `hit`, or `centerHit`; `BattlefieldApp` submits `resolveFire` through `MatchCoordinator`. Damage, cascade, and legality remain engine-only. The shot-result overlay has `testID`: `shot-result`, then input returns to RPS.
- `src/scene/FireEffects.tsx` consumes one-shot events from `FireEventQueue`. Both player and AI shots use the same four pooled projectiles; destruction emits into one 192-slot instanced debris pool and a short decaying camera shake. Animation and development FPS sampling use `useFrame` and mutable refs, never per-frame React state.

## Debug replay

- QA can render `BattlefieldApp debug` to launch the deterministic fully built battlefield and a **下一個快照：開火** button (`accessibilityLabel`: `播放下一個引擎快照`). Normal development and production launches use the real match loop.
- The button submits the next scripted engine commands, removing two blue shield layers through an authoritative center hit.
- Headless equivalent: `./node_modules/.bin/tsx scripts/app-replay.ts`.

## Verification

- Unit/integration: `./node_modules/.bin/vitest run`
- Types: `./node_modules/.bin/tsc --noEmit`
- Native development builds: `./node_modules/.bin/expo run:ios` and `./node_modules/.bin/expo run:android`
