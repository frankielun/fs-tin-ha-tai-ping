import type { EngineEvent, MatchMode } from "../engine/index";

/** The MVP SFX set (ticket 10). No music — cues only. */
export type SfxCue = "rpsThrow" | "cannonFire" | "shatter" | "victory" | "defeat";

/**
 * Maps one-shot engine events to sound cues. Pure and testable; the audio
 * player (src/app/sfx.ts) consumes the result. Presentation only — it never
 * feeds anything back into the engine.
 *
 * `mode` decides the match-over sting: in pass-and-play both players are
 * humans, so any winner gets the victory sting; vs AI, losing to the AI is
 * the defeat sting.
 */
export function sfxCueForEngineEvent(event: EngineEvent, mode: MatchMode | null): SfxCue | null {
  switch (event.type) {
    case "rpsResolved":
      return "rpsThrow";
    case "fireStarted":
      return "cannonFire";
    case "matchOver":
      return mode === "passAndPlay" || event.winner === "player1" ? "victory" : "defeat";
    default:
      return null;
  }
}
