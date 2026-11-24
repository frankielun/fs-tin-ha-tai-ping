import { describe, expect, it } from "vitest";
import { FIRE_TUNING_VERSION, getFireTuning } from "./tuning/index.js";

const DISTANCES = [0, 0.25, 0.5, 0.75, 1] as const;

describe("fire tuning", () => {
  it("returns versioned, valid tuning for both weapons at every range", () => {
    for (const weapon of ["cannon", "warplane"] as const) {
      for (const distance of DISTANCES) {
        const tuning = getFireTuning(weapon, distance);

        expect(tuning.version).toBe(FIRE_TUNING_VERSION);
        expect(tuning.weapon).toBe(weapon);
        expect(tuning.normalizedDistance).toBe(distance);
        expect(tuning.crosshairSpeed).toBeGreaterThan(0);
        expect(tuning.bullseyeRadius).toBeGreaterThan(tuning.centerRadius);
        expect(tuning.centerRadius).toBeGreaterThan(0);
      }
    }
  });

  it("linearly interpolates curves and clamps out-of-range distances", () => {
    const close = getFireTuning("cannon", 0);
    const middle = getFireTuning("cannon", 0.5);
    const long = getFireTuning("cannon", 1);
    const interpolated = getFireTuning("cannon", 0.25);

    expect(interpolated.crosshairSpeed).toBeCloseTo(
      (close.crosshairSpeed + middle.crosshairSpeed) / 2,
    );
    expect(interpolated.bullseyeRadius).toBeCloseTo(
      (close.bullseyeRadius + middle.bullseyeRadius) / 2,
    );
    expect(getFireTuning("cannon", -1)).toEqual(close);
    expect(getFireTuning("cannon", 2)).toEqual(long);
  });

  it("gives cannons the larger close-range bullseye", () => {
    const cannon = getFireTuning("cannon", 0);
    const warplane = getFireTuning("warplane", 0);

    expect(cannon.bullseyeRadius).toBeGreaterThan(warplane.bullseyeRadius);
    expect(cannon.bullseyeRadius).toBeGreaterThan(getFireTuning("cannon", 1).bullseyeRadius);
  });

  it("crosses over to larger, steadier warplane aiming at long range", () => {
    const closeCannon = getFireTuning("cannon", 0);
    const closeWarplane = getFireTuning("warplane", 0);
    const longCannon = getFireTuning("cannon", 1);
    const longWarplane = getFireTuning("warplane", 1);

    expect(longWarplane.bullseyeRadius).toBeGreaterThan(longCannon.bullseyeRadius);
    expect(longWarplane.crosshairSpeed).toBeLessThan(longCannon.crosshairSpeed);
    expect(longWarplane.crosshairSpeed).toBeLessThan(closeWarplane.crosshairSpeed);
    expect(closeCannon.crosshairSpeed).toBeLessThan(closeWarplane.crosshairSpeed);
  });

  it("has a demonstrable bullseye-radius crossover between close and long range", () => {
    const radiusDifference = (weaponDistance: number): number =>
      getFireTuning("cannon", weaponDistance).bullseyeRadius -
      getFireTuning("warplane", weaponDistance).bullseyeRadius;

    expect(radiusDifference(0)).toBeGreaterThan(0);
    expect(radiusDifference(1)).toBeLessThan(0);
  });
});
