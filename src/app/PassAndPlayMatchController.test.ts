import { describe, expect, it } from "vitest";
import type { EngineEvent } from "../engine/index";
import { MatchCoordinator } from "./MatchCoordinator";
import { PassAndPlayMatchController } from "./PassAndPlayMatchController";

function createMatch() {
  const coordinator = new MatchCoordinator();
  const events: EngineEvent[] = [];
  coordinator.subscribeToEvents((event) => events.push(event));
  const match = new PassAndPlayMatchController({ coordinator, seed: 31 });
  return { coordinator, events, match };
}

describe("PassAndPlayMatchController", () => {
  it("starts a pass-and-play match with no AI involved", () => {
    const { coordinator } = createMatch();

    expect(coordinator.getSnapshot()).toMatchObject({
      status: "rps",
      mode: "passAndPlay",
      difficulty: null,
      round: 1,
      seed: 31,
      pendingRps: [],
    });
  });

  it("routes the first throw to 紅方 and the blind second throw to 藍方", () => {
    const { match } = createMatch();

    expect(match.nextThrowPlayer()).toBe("player1");

    match.submitRps("player1", "rock");
    expect(match.coordinator.getSnapshot().pendingRps).toEqual(["player1"]);
    expect(match.coordinator.getSnapshot().status).toBe("rps");
    expect(match.nextThrowPlayer()).toBe("player2");
  });

  it("resolves the round only after both blind throws arrive", () => {
    const { coordinator, events, match } = createMatch();

    match.submitRps("player1", "rock");
    expect(events.map((event) => event.type)).toEqual(["matchStarted"]);

    match.submitRps("player2", "scissors");

    expect(coordinator.getSnapshot()).toMatchObject({
      status: "action",
      turnPlayer: "player1",
      pendingRps: [],
    });
    expect(events.map((event) => event.type)).toEqual([
      "matchStarted",
      "rpsResolved",
      "roundWon",
    ]);
  });

  it("keeps the round in blind entry after a draw", () => {
    const { coordinator, match } = createMatch();

    match.submitRps("player1", "rock");
    match.submitRps("player2", "rock");

    expect(coordinator.getSnapshot()).toMatchObject({
      status: "rps",
      round: 1,
      turnPlayer: null,
      pendingRps: [],
    });
    expect(match.nextThrowPlayer()).toBe("player1");
  });

  it("ignores a duplicate throw from the same player in the same round", () => {
    const { coordinator, match } = createMatch();

    match.submitRps("player1", "rock");
    const sequence = coordinator.getSnapshot().sequence;

    match.submitRps("player1", "paper");

    expect(coordinator.getLastError()).toBeNull();
    expect(coordinator.getSnapshot().sequence).toBe(sequence);
    expect(coordinator.getSnapshot().pendingRps).toEqual(["player1"]);
  });

  it("accepts no throws outside the RPS phase", () => {
    const { coordinator, match } = createMatch();

    match.submitRps("player1", "rock");
    match.submitRps("player2", "scissors");
    const before = coordinator.getSnapshot();
    const sequence = before.sequence;

    match.submitRps("player2", "paper");

    expect(coordinator.getSnapshot().sequence).toBe(sequence);
    expect(coordinator.getSnapshot()).toBe(before);
  });
});
