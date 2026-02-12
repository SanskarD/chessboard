import { useMemo } from "react";
import { useGameStore } from "../store/gameStore";
import { getPieceImagePath, PIECE_VALUES } from "../utils/boardUtils";

/**
 * CapturedPieces — shows pieces captured by each side, sorted by value.
 * Also displays material advantage.
 */
export default function CapturedPieces({ color }) {
  const capturedPieces = useGameStore((s) => s.capturedPieces);

  // Pieces captured BY this color (i.e., opponent's pieces taken)
  const pieces = capturedPieces[color] || [];

  const sortedPieces = useMemo(() => {
    return [...pieces].sort((a, b) => PIECE_VALUES[b] - PIECE_VALUES[a]);
  }, [pieces]);

  const materialValue = useMemo(() => {
    return pieces.reduce((sum, p) => sum + PIECE_VALUES[p], 0);
  }, [pieces]);

  // Opponent's material
  const opponentColor = color === "w" ? "b" : "w";
  const opponentPieces = capturedPieces[opponentColor] || [];
  const opponentMaterial = useMemo(() => {
    return opponentPieces.reduce((sum, p) => sum + PIECE_VALUES[p], 0);
  }, [opponentPieces]);

  const advantage = materialValue - opponentMaterial;

  // The captured pieces are opponent-colored
  const capturedColor = color === "w" ? "b" : "w";

  return (
    <div className="flex items-center gap-0.5 min-h-[24px] flex-wrap">
      {sortedPieces.map((piece, idx) => (
        <img
          key={`${piece}-${idx}`}
          src={getPieceImagePath(piece, capturedColor)}
          alt={piece}
          className="w-5 h-5 opacity-80"
          draggable={false}
        />
      ))}
      {advantage > 0 && (
        <span className="text-cyan text-xs ml-1 font-semibold drop-shadow-[0_0_4px_rgba(34,211,238,0.3)]">
          +{advantage}
        </span>
      )}
    </div>
  );
}
