import type { Difficulty, MatchMode } from "../engine/index";

/** The start-screen selection that persists for the whole match. */
export interface MatchSettings {
  readonly mode: MatchMode;
  /** Only meaningful for vs-AI matches; pass-and-play has no difficulty. */
  readonly difficulty: Difficulty | null;
}

export const DEFAULT_MATCH_SETTINGS: MatchSettings = {
  mode: "vsAi",
  difficulty: "easy",
};

export function modeLabel(mode: MatchMode): string {
  return mode === "passAndPlay" ? "兩人同機" : "對電腦";
}

export function difficultyLabel(difficulty: Difficulty): string {
  return difficulty === "standard" ? "標準" : "簡單";
}

/** Header caption proving the selection persisted into the match. */
export function matchSettingsLabel(settings: MatchSettings): string {
  if (settings.mode === "passAndPlay") return modeLabel(settings.mode);
  const difficulty = settings.difficulty ?? "easy";
  return `${modeLabel(settings.mode)}·${difficultyLabel(difficulty)}`;
}
