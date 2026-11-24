import { describe, expect, it } from "vitest";
import { createDemoCoordinator } from "../app/replay";
import { getTargetOptions, getWeaponOptions, normalizedTargetDistance } from "./fire-options";

describe("fire selection projection", () => {
  it("offers only surviving weapons and exact engine legal target IDs", () => {
    const coordinator = createDemoCoordinator();
    coordinator.dispatch({ type: "submitRps", playerId: "player1", choice: "rock" });
    coordinator.dispatch({ type: "submitRps", playerId: "player2", choice: "scissors" });
    const snapshot = coordinator.getSnapshot();
    const weapons = getWeaponOptions(snapshot, "player1");
    const targets = getTargetOptions(snapshot);

    expect(weapons.map((item) => item.id)).toEqual([
      "player1-cannon-1",
      "player1-cannon-2",
      "player1-warplane-3",
    ]);
    expect(snapshot.legalTargetIds).toEqual([
      "player2-shield-5",
      "player2-shield-4",
      "player2-shield-3",
      "player2-shield-2",
      "player2-shield-1",
    ]);
    expect(targets.map((item) => item.id)).toEqual(snapshot.legalTargetIds);
    expect(targets.some((item) => item.kind === "flag" || item.kind === "character")).toBe(false);
  });

  it("maps deeper fortress pieces to longer normalized aim distances", () => {
    expect(normalizedTargetDistance("shield")).toBeLessThan(normalizedTargetDistance("cannon"));
    expect(normalizedTargetDistance("cannon")).toBeLessThan(normalizedTargetDistance("flag"));
    expect(normalizedTargetDistance("flag")).toBeLessThan(normalizedTargetDistance("character"));
  });
});
