import { describe, expect, it } from "vitest";
import type { RandomSource, RpsChoice } from "../engine/index";
import { BLIND_SYMBOLS, createBlindSlots } from "./blind-select";

const ALL_CHOICES: readonly RpsChoice[] = ["rock", "paper", "scissors"];

function sequenceRandom(values: readonly number[]): RandomSource {
  let index = 0;
  return () => {
    const value = values[index] ?? 0;
    index += 1;
    return value;
  };
}

describe("createBlindSlots", () => {
  it("always hides every throw exactly once behind the three symbols", () => {
    for (const random of [() => 0, () => 0.5, () => 0.999999, () => 0.123456]) {
      const slots = createBlindSlots(random);
      expect(slots.map((slot) => slot.symbol)).toEqual([...BLIND_SYMBOLS]);
      expect(slots.map((slot) => slot.choice).sort()).toEqual([...ALL_CHOICES].sort());
    }
  });

  it("is deterministic for an injected random source", () => {
    const first = createBlindSlots(sequenceRandom([0.7, 0.2, 0.9]));
    const second = createBlindSlots(sequenceRandom([0.7, 0.2, 0.9]));
    expect(first).toEqual(second);
  });

  it("covers every rotation so a tap position does not map to a fixed throw", () => {
    const seenBehindFirst = new Set<RpsChoice>();
    seenBehindFirst.add(createBlindSlots(() => 0)[0]!.choice);
    seenBehindFirst.add(createBlindSlots(() => 0.45)[0]!.choice);
    seenBehindFirst.add(createBlindSlots(() => 0.9)[0]!.choice);
    expect([...seenBehindFirst].sort()).toEqual([...ALL_CHOICES].sort());
  });

  it("ignores out-of-range random values without losing a throw", () => {
    for (const value of [Number.NaN, 0, -1, 1.5]) {
      const slots = createBlindSlots(() => value);
      expect(slots.map((slot) => slot.choice).sort()).toEqual([...ALL_CHOICES].sort());
    }
  });
});
