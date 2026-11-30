import type { RandomSource, RpsChoice } from "../engine/index";

/** Neutral glyphs shown on the three identical blind buttons. */
export const BLIND_SYMBOLS = ["甲", "乙", "丙"] as const;

export interface BlindSlot {
  /** Public button glyph. It never reveals the throw by position alone. */
  readonly symbol: string;
  /** The throw hidden behind the button, revealed only at engine reveal. */
  readonly choice: RpsChoice;
}

const CHOICES: readonly RpsChoice[] = ["rock", "paper", "scissors"];

/**
 * Scramble which throw hides behind each blind button. The mapping changes
 * every hand-off so a peeking opponent cannot decode a tap position; the
 * mapping itself is only shown to the player inside the private select
 * screen, after the hand-off prompt asks the opponent to look away.
 */
export function createBlindSlots(random: RandomSource): readonly BlindSlot[] {
  const pool = [...CHOICES];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const value = random();
    const bounded = Number.isFinite(value) && value > 0 ? value : 0;
    const j = Math.min(Math.floor(bounded * (i + 1)), i);
    const safeI = pool[i] as RpsChoice;
    const safeJ = pool[j] as RpsChoice;
    pool[i] = safeJ;
    pool[j] = safeI;
  }
  return pool.map((choice, index) => ({
    symbol: BLIND_SYMBOLS[index] as string,
    choice,
  }));
}
