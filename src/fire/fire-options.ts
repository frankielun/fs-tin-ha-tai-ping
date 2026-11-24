import type { PieceKind, PieceSnapshot, PlayerId, PublicGameSnapshot } from "../engine/index";
import type { FireWeapon } from "./tuning";

export interface FireOption {
  readonly id: string;
  readonly label: string;
  readonly kind: PieceKind;
}

const KIND_LABELS: Readonly<Record<PieceKind, string>> = {
  character: "字",
  flag: "旗",
  shield: "保護罩",
  cannon: "大炮",
  warplane: "戰機",
};

function option(piece: PieceSnapshot, index: number): FireOption {
  return { id: piece.id, kind: piece.kind, label: `${KIND_LABELS[piece.kind]} ${index + 1}` };
}

export function getWeaponOptions(snapshot: PublicGameSnapshot, playerId: PlayerId): readonly FireOption[] {
  return snapshot.players[playerId].weapons
    .filter((piece) => !piece.destroyed && (piece.kind === "cannon" || piece.kind === "warplane"))
    .map(option);
}

export function getTargetOptions(snapshot: PublicGameSnapshot): readonly FireOption[] {
  const defenderId: PlayerId = snapshot.turnPlayer === "player2" ? "player1" : "player2";
  const defender = snapshot.players[defenderId];
  const pieces = [...defender.shields, ...defender.weapons, ...defender.flags, ...defender.characters];
  return snapshot.legalTargetIds.flatMap((id) => {
    const index = pieces.findIndex((piece) => piece.id === id);
    const piece = pieces[index];
    return piece === undefined ? [] : [option(piece, index)];
  });
}

/** Presentation distance only; target legality remains exclusively engine-owned. */
export function normalizedTargetDistance(kind: PieceKind): number {
  switch (kind) {
    case "shield": return 0.2;
    case "cannon":
    case "warplane": return 0.5;
    case "flag": return 0.75;
    case "character": return 1;
  }
}

export function isFireWeapon(kind: PieceKind): kind is FireWeapon {
  return kind === "cannon" || kind === "warplane";
}
