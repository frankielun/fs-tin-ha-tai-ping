import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import type { SfxCue } from "./sfx-cues";

// Mixed below SFX-comfort levels: quiet synthesis plus a sub-unity player
// volume. No music — the MVP is SFX only (spec: sound decisions).
const SFX_VOLUME = 0.55;

interface SfxState {
  readonly players: Readonly<Record<SfxCue, AudioPlayer>>;
}

let state: SfxState | null = null;

function loadPlayer(cue: SfxCue, module: number): AudioPlayer {
  const player = createAudioPlayer(module);
  player.volume = SFX_VOLUME;
  return player;
}

function initialize(): SfxState | null {
  try {
    // Respect the device mute switch: iOS silent mode must silence the game.
    // `mixWithOthers` keeps short one-shot SFX from stealing audio focus, and
    // the app never plays in the background.
    void setAudioModeAsync({
      playsInSilentMode: false,
      interruptionMode: "mixWithOthers",
      shouldPlayInBackground: false,
    });
    const players = {
      rpsThrow: loadPlayer("rpsThrow", require("../../assets/sfx/rps-throw.wav")),
      cannonFire: loadPlayer("cannonFire", require("../../assets/sfx/cannon-fire.wav")),
      shatter: loadPlayer("shatter", require("../../assets/sfx/shatter.wav")),
      victory: loadPlayer("victory", require("../../assets/sfx/victory.wav")),
      defeat: loadPlayer("defeat", require("../../assets/sfx/defeat.wav")),
    };
    return { players };
  } catch (error) {
    // Sound is never allowed to break the match loop.
    console.log("[SFX] disabled:", error instanceof Error ? error.message : String(error));
    return null;
  }
}

function ensure(): SfxState | null {
  if (state === null) state = initialize();
  return state;
}

// Initialize at import time (app startup): players load asynchronously, so an
// eager start guarantees the first cue — the RPS throw seconds after launch —
// is not swallowed by cold-start loading.
ensure();

/** Fire one short, unobtrusive cue. Safe to call from any layer, idempotent. */
export function playSfx(cue: SfxCue): void {
  const sfx = ensure();
  if (sfx === null) return;
  try {
    const player = sfx.players[cue];
    player.seekTo(0);
    player.play();
    if (__DEV__) console.log(`[SFX] play ${cue}`);
  } catch (error) {
    if (__DEV__) console.log(`[SFX] failed ${cue}:`, error instanceof Error ? error.message : String(error));
  }
}
