import type { PieceKind, PlayerId } from "../engine/index";

export interface FirePosition {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

const CHARACTER_SLOTS = ["tian", "xia", "tai", "ping"] as const;

function trailingNumber(pieceId: string): number {
  const value = Number(pieceId.split("-").at(-1));
  return Number.isFinite(value) ? Math.max(1, value) - 1 : 0;
}

/** Cosmetic world-space anchors; durable visibility still comes only from snapshots. */
export function pieceWorldPosition(pieceId: string, kind: PieceKind): FirePosition {
  const playerId: PlayerId = pieceId.startsWith("player2") ? "player2" : "player1";
  const side = playerId === "player1" ? 1 : -1;
  const slot = trailingNumber(pieceId);
  switch (kind) {
    case "shield":
      return { x: 0, y: 1.65, z: side * 4.25 };
    case "flag":
      return { x: -1.2 + slot * 1.2, y: 1.85, z: side * 4.25 };
    case "character": {
      const characterSlot = Math.max(0, CHARACTER_SLOTS.findIndex((name) => pieceId.endsWith(`-${name}`)));
      return { x: -1.35 + characterSlot * 0.9, y: 1.15, z: side * 3.02 };
    }
    case "cannon":
      return { x: -1.15 + slot * 1.15, y: 1.2, z: side * 3.8 };
    case "warplane":
      return { x: -1.25 + slot * 1.25, y: 2.4, z: side * 4.4 };
  }
}
