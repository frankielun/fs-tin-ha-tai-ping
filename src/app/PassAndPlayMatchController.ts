import type { PlayerId, PublicGameSnapshot, RpsChoice } from "../engine/index";
import { MatchCoordinator } from "./MatchCoordinator";

export interface PassAndPlayMatchOptions {
  readonly seed: number;
  readonly coordinator?: MatchCoordinator;
}

/**
 * Pass-and-play route: both throws are human, so there is no AI policy.
 * The controller only routes each player's blind entry through the sole
 * engine dispatcher; the chosen throw stays redacted until the reveal.
 */
export class PassAndPlayMatchController {
  public readonly coordinator: MatchCoordinator;

  public constructor(options: PassAndPlayMatchOptions) {
    this.coordinator = options.coordinator ?? new MatchCoordinator();
    this.coordinator.dispatch({
      type: "startMatch",
      mode: "passAndPlay",
      seed: options.seed,
    });
  }

  /** 紅方 always throws first; the second throw goes to whoever is still pending. */
  public nextThrowPlayer(): PlayerId | null {
    const snapshot = this.coordinator.getSnapshot();
    if (snapshot.status !== "rps") return null;
    if (snapshot.pendingRps.length === 0) return "player1";
    return snapshot.pendingRps.includes("player1") ? "player2" : "player1";
  }

  public submitRps(playerId: PlayerId, choice: RpsChoice): PublicGameSnapshot {
    const before = this.coordinator.getSnapshot();
    if (before.status !== "rps" || before.pendingRps.includes(playerId)) return before;
    this.coordinator.dispatch({ type: "submitRps", playerId, choice });
    return this.coordinator.getSnapshot();
  }
}
