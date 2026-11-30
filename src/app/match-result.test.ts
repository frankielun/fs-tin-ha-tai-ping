import { describe, expect, it } from "vitest";
import type { Action, PublicGameSnapshot } from "../engine/index";
import { GameEngine } from "../engine/index";
import { projectMatchResult } from "./match-result";

type Side = "player1" | "player2";

function other(side: Side): Side {
  return side === "player1" ? "player2" : "player1";
}

function repeated(action: Action, count: number): readonly Action[] {
  return Array.from({ length: count }, () => action);
}

/**
 * Reach a genuine matchOver only through engine commands: the future winner
 * builds one cannon, the loser builds a full fortress, then the winner fires
 * center hits until the engine ends the match.
 */
function finishedSnapshot(mode: "vsAi" | "passAndPlay", winner: Side): PublicGameSnapshot {
  const engine = new GameEngine();
  engine.dispatch({ type: "startMatch", mode, seed: 7 });

  const winnerPlan: readonly Action[] = [
    ...repeated("writeCharacter", 4),
    ...repeated("plantFlag", 3),
    "raiseShield",
    "deployCannon",
  ];
  const loserPlan: readonly Action[] = [
    ...repeated("writeCharacter", 4),
    ...repeated("plantFlag", 3),
    ...repeated("raiseShield", 5),
  ];

  const playRound = (roundWinner: Side, action: Action): void => {
    const [first, second] = roundWinner === "player1" ? ["rock", "scissors"] : ["scissors", "rock"];
    engine.dispatch({ type: "submitRps", playerId: "player1", choice: first as "rock" | "scissors" });
    engine.dispatch({ type: "submitRps", playerId: "player2", choice: second as "rock" | "scissors" });
    const result = engine.dispatch({ type: "chooseAction", action });
    if (result.error !== undefined) throw new Error(`helper build failed: ${result.error.code}`);
  };

  for (const action of winnerPlan) playRound(winner, action);
  for (const action of loserPlan) playRound(other(winner), action);

  let guard = 0;
  while (engine.getSnapshot().status !== "over" && guard < 100) {
    guard += 1;
    const snapshot = engine.getSnapshot();
    if (snapshot.status === "rps") {
      const [first, second] = winner === "player1" ? ["rock", "scissors"] : ["scissors", "rock"];
      engine.dispatch({ type: "submitRps", playerId: "player1", choice: first as "rock" | "scissors" });
      engine.dispatch({ type: "submitRps", playerId: "player2", choice: second as "rock" | "scissors" });
      continue;
    }
    if (snapshot.status === "action" || snapshot.status === "fire") {
      const weapon = snapshot.players[winner].weapons.find((piece) => !piece.destroyed);
      const targetId = snapshot.legalTargetIds[0];
      if (weapon === undefined || targetId === undefined) {
        throw new Error("helper expected a legal shot before matchOver");
      }
      engine.dispatch({ type: "resolveFire", weaponId: weapon.id, targetId, quality: "centerHit" });
      continue;
    }
    throw new Error(`unexpected status ${snapshot.status} in test helper`);
  }
  if (engine.getSnapshot().status !== "over") throw new Error("helper never reached matchOver");
  return engine.getSnapshot();
}

describe("projectMatchResult", () => {
  it("returns null while the match is running", () => {
    const snapshot = new GameEngine().dispatch({ type: "startMatch", mode: "vsAi", seed: 7 }).snapshot;
    expect(projectMatchResult(snapshot)).toBeNull();
  });

  it("announces victory when the human beats the AI", () => {
    const model = projectMatchResult(finishedSnapshot("vsAi", "player1"));

    expect(model).toMatchObject({ title: "勝利！", tone: "win" });
  });

  it("announces defeat when the AI beats the human", () => {
    const model = projectMatchResult(finishedSnapshot("vsAi", "player2"));

    expect(model).toMatchObject({ title: "戰敗…", tone: "lose" });
  });

  it("announces the winning colour in pass-and-play", () => {
    expect(projectMatchResult(finishedSnapshot("passAndPlay", "player1"))).toMatchObject({
      title: "紅方勝出！",
      tone: "player1",
    });
    expect(projectMatchResult(finishedSnapshot("passAndPlay", "player2"))).toMatchObject({
      title: "藍方勝出！",
      tone: "player2",
    });
  });
});
