import type { PublicGameSnapshot } from "../engine/index";

export type MatchResultTone = "win" | "lose" | "player1" | "player2";

export interface MatchResultModel {
  readonly title: string;
  readonly detail: string;
  readonly tone: MatchResultTone;
}

/**
 * Presentation only: the winner comes from the engine snapshot's
 * `matchOver`-driven status, never from local bookkeeping.
 */
export function projectMatchResult(snapshot: PublicGameSnapshot): MatchResultModel | null {
  if (snapshot.status !== "over" || snapshot.winner === null) return null;

  if (snapshot.mode === "passAndPlay") {
    return snapshot.winner === "player1"
      ? { title: "紅方勝出！", detail: "紅方堡壘存活到最後", tone: "player1" }
      : { title: "藍方勝出！", detail: "藍方堡壘存活到最後", tone: "player2" };
  }

  return snapshot.winner === "player1"
    ? { title: "勝利！", detail: "你完全摧毀咗電腦嘅堡壘", tone: "win" }
    : { title: "戰敗…", detail: "你嘅堡壘被完全摧毀", tone: "lose" };
}
