export const FIRE_TUNING_VERSION = "fire-tuning-v1" as const;

export type FireWeapon = "cannon" | "warplane";

export interface FireTuning {
  readonly version: typeof FIRE_TUNING_VERSION;
  readonly weapon: FireWeapon;
  readonly normalizedDistance: number;
  readonly crosshairSpeed: number;
  readonly bullseyeRadius: number;
  readonly centerRadius: number;
}

type CurvePoint = readonly [distance: number, value: number];
type Curve = readonly CurvePoint[];

interface WeaponTuningProfile {
  readonly crosshairSpeed: Curve;
  readonly bullseyeRadius: Curve;
  readonly centerRadius: Curve;
}

const PROFILES: Readonly<Record<FireWeapon, WeaponTuningProfile>> = {
  cannon: {
    crosshairSpeed: [
      [0, 1.1],
      [0.5, 1.45],
      [1, 2.1],
    ],
    bullseyeRadius: [
      [0, 0.48],
      [0.5, 0.34],
      [1, 0.16],
    ],
    centerRadius: [
      [0, 0.17],
      [0.5, 0.12],
      [1, 0.05],
    ],
  },
  warplane: {
    crosshairSpeed: [
      [0, 1.65],
      [0.5, 1.4],
      [1, 1.05],
    ],
    bullseyeRadius: [
      [0, 0.34],
      [0.5, 0.33],
      [1, 0.3],
    ],
    centerRadius: [
      [0, 0.11],
      [0.5, 0.1],
      [1, 0.09],
    ],
  },
};

function clampDistance(distance: number): number {
  return Math.min(1, Math.max(0, distance));
}

function sampleCurve(curve: Curve, distance: number): number {
  const lastPoint = curve[curve.length - 1];
  const firstPoint = curve[0];
  if (firstPoint === undefined || lastPoint === undefined) {
    throw new Error("Fire tuning curves must not be empty.");
  }
  if (distance <= firstPoint[0]) return firstPoint[1];
  if (distance >= lastPoint[0]) return lastPoint[1];

  for (let index = 1; index < curve.length; index += 1) {
    const end = curve[index];
    const start = curve[index - 1];
    if (start === undefined || end === undefined || distance > end[0]) continue;

    const progress = (distance - start[0]) / (end[0] - start[0]);
    return start[1] + (end[1] - start[1]) * progress;
  }

  return lastPoint[1];
}

/** Returns the aim tuning at a normalized distance, clamped to [0, 1]. */
export function getFireTuning(
  weapon: FireWeapon,
  normalizedDistance: number,
): FireTuning {
  const distance = clampDistance(normalizedDistance);
  const profile = PROFILES[weapon];

  return {
    version: FIRE_TUNING_VERSION,
    weapon,
    normalizedDistance: distance,
    crosshairSpeed: sampleCurve(profile.crosshairSpeed, distance),
    bullseyeRadius: sampleCurve(profile.bullseyeRadius, distance),
    centerRadius: sampleCurve(profile.centerRadius, distance),
  };
}
