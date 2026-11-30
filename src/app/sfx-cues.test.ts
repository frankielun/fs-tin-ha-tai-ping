import { describe, expect, it } from "vitest";
import type { EngineEvent } from "../engine/index";
import { sfxCueForEngineEvent } from "./sfx-cues";

describe("sfxCueForEngineEvent", () => {
  it("maps the RPS reveal to the throw whoosh", () => {
    const event: EngineEvent = {
      type: "rpsResolved",
      sequence: 1,
      winner: "player1",
      choices: { player1: "rock", player2: "scissors" },
    };
    expect(sfxCueForEngineEvent(event, "vsAi")).toBe("rpsThrow");
    expect(sfxCueForEngineEvent(event, null)).toBe("rpsThrow");
  });

  it("maps every fire start to the cannon boom", () => {
    const event: EngineEvent = {
      type: "fireStarted",
      sequence: 2,
      attacker: "player1",
      weaponId: "player1-cannon-1",
      targetId: "player2-shield-1",
    };
    expect(sfxCueForEngineEvent(event, "vsAi")).toBe("cannonFire");
  });

  it("stings victory when player1 wins vs AI", () => {
    const event: EngineEvent = { type: "matchOver", sequence: 3, winner: "player1", loser: "player2" };
    expect(sfxCueForEngineEvent(event, "vsAi")).toBe("victory");
  });

  it("stings defeat when the AI wins vs AI", () => {
    const event: EngineEvent = { type: "matchOver", sequence: 4, winner: "player2", loser: "player1" };
    expect(sfxCueForEngineEvent(event, "vsAi")).toBe("defeat");
  });

  it("celebrates either human winner in pass-and-play", () => {
    const lost: EngineEvent = { type: "matchOver", sequence: 5, winner: "player2", loser: "player1" };
    const won: EngineEvent = { type: "matchOver", sequence: 6, winner: "player1", loser: "player2" };
    expect(sfxCueForEngineEvent(lost, "passAndPlay")).toBe("victory");
    expect(sfxCueForEngineEvent(won, "passAndPlay")).toBe("victory");
  });

  it("ignores events outside the MVP SFX set", () => {
    const events: EngineEvent[] = [
      { type: "matchStarted", sequence: 7, matchId: "m1" },
      { type: "roundWon", sequence: 8, playerId: "player1" },
      { type: "pieceBuilt", sequence: 9, playerId: "player1", pieceId: "p", kind: "cannon" },
      { type: "shotResolved", sequence: 10, quality: "centerHit", damage: 2 },
      { type: "pieceDamaged", sequence: 11, pieceId: "p", damage: 1 },
      { type: "pieceDestroyed", sequence: 12, pieceId: "p", kind: "shield" },
      { type: "repairCompleted", sequence: 13, pieceId: "p" },
    ];
    for (const event of events) {
      expect(sfxCueForEngineEvent(event, "vsAi")).toBeNull();
    }
  });
});
