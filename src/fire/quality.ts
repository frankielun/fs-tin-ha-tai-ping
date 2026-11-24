import type { HitQuality } from "../engine/contracts.js";

export interface NormalizedCrosshairPosition {
  readonly x: number;
  readonly y: number;
}

export interface AimRadii {
  readonly bullseyeRadius: number;
  readonly centerRadius: number;
}

/**
 * Maps a crosshair position relative to the target center to hit quality.
 * Position and radii use the same normalized target coordinate system.
 * Both the center and bullseye boundaries count as hits.
 */
export function getHitQuality(
  position: NormalizedCrosshairPosition,
  tuning: AimRadii,
): HitQuality {
  const distanceSquared = position.x * position.x + position.y * position.y;

  if (distanceSquared > tuning.bullseyeRadius * tuning.bullseyeRadius) return "miss";
  if (distanceSquared <= tuning.centerRadius * tuning.centerRadius) return "centerHit";
  return "hit";
}
