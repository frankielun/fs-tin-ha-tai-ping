import { describe, expect, it } from "vitest";
import { DEFAULT_MATCH_SETTINGS, difficultyLabel, matchSettingsLabel, modeLabel } from "./match-settings";

describe("match settings", () => {
  it("defaults to an easy vs-AI match", () => {
    expect(DEFAULT_MATCH_SETTINGS).toEqual({ mode: "vsAi", difficulty: "easy" });
  });

  it("labels modes and difficulties in Traditional Chinese", () => {
    expect(modeLabel("vsAi")).toBe("對電腦");
    expect(modeLabel("passAndPlay")).toBe("兩人同機");
    expect(difficultyLabel("easy")).toBe("簡單");
    expect(difficultyLabel("standard")).toBe("標準");
  });

  it("renders the persisted header caption per mode", () => {
    expect(matchSettingsLabel({ mode: "vsAi", difficulty: "standard" })).toBe("對電腦·標準");
    expect(matchSettingsLabel({ mode: "vsAi", difficulty: "easy" })).toBe("對電腦·簡單");
    expect(matchSettingsLabel({ mode: "passAndPlay", difficulty: null })).toBe("兩人同機");
  });
});
