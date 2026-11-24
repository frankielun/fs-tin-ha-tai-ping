import { describe, expect, it } from "vitest";
import { getHitQuality } from "./quality.js";
import { getFireTuning } from "./tuning/index.js";

describe("getHitQuality", () => {
  const tuning = { bullseyeRadius: 0.4, centerRadius: 0.1 };

  it("maps positions inside and on the center boundary to centerHit", () => {
    expect(getHitQuality({ x: 0, y: 0 }, tuning)).toBe("centerHit");
    expect(getHitQuality({ x: 0.05, y: 0.05 }, tuning)).toBe("centerHit");
    expect(getHitQuality({ x: 0.1, y: 0 }, tuning)).toBe("centerHit");
  });

  it("maps positions between the radii and on the bullseye boundary to hit", () => {
    expect(getHitQuality({ x: 0.2, y: 0 }, tuning)).toBe("hit");
    expect(getHitQuality({ x: 0.4, y: 0 }, tuning)).toBe("hit");
  });

  it("maps positions outside the bullseye to miss", () => {
    expect(getHitQuality({ x: 0.41, y: 0 }, tuning)).toBe("miss");
    expect(getHitQuality({ x: 0, y: -0.5 }, tuning)).toBe("miss");
  });

  it("uses radial distance in both normalized axes", () => {
    expect(getHitQuality({ x: 0.06, y: 0.08 }, tuning)).toBe("centerHit");
    expect(getHitQuality({ x: 0.24, y: 0.32 }, tuning)).toBe("hit");
    expect(getHitQuality({ x: 0.3, y: 0.4 }, tuning)).toBe("miss");
  });

  it("accepts weapon tuning returned by the typed accessor", () => {
    const cannon = getFireTuning("cannon", 0);

    expect(getHitQuality({ x: 0, y: 0 }, cannon)).toBe("centerHit");
    expect(getHitQuality({ x: cannon.bullseyeRadius, y: 0 }, cannon)).toBe("hit");
  });
});
