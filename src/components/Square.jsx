import { memo } from "react";
import clsx from "clsx";
import Piece from "./Piece";

/**
 * Square — a single board square with highlighting and click handling.
 */
const Square = memo(function Square({
  square,
  piece,
  isLight,
  isSelected,
  isLegalMove,
  isLastMove,
  isCheck,
  boardRef,
  onSquareClick,
  onMoveAttempt,
}) {
  const hasCapture = isLegalMove && piece;

  return (
    <div
      className={clsx(
        "relative aspect-square transition-colors duration-150",
        // Base — futuristic dark tones with subtle border grid
        isLight
          ? "bg-[#1a2744] border-[0.5px] border-white/[0.04]"
          : "bg-[#0c1629] border-[0.5px] border-white/[0.02]",
        // Last move — dim violet glow
        isLastMove && (isLight ? "bg-[#2a1f5e]" : "bg-[#1e1550]"),
        // Selected — brighter violet
        isSelected && (isLight ? "bg-[#3b2d7a]" : "bg-[#2d1f6e]"),
        // Check
        isCheck && "square-highlight-pulse",
      )}
      onClick={() => onSquareClick(square)}
      data-square={square}
    >
      {/* Legal move indicator */}
      {isLegalMove && !hasCapture && (
        <div className="move-dot absolute inset-0 z-20 pointer-events-none" />
      )}
      {isLegalMove && hasCapture && (
        <div className="capture-ring absolute inset-0 z-20 pointer-events-none" />
      )}

      {/* Piece */}
      {piece && (
        <Piece
          piece={piece}
          square={square}
          boardRef={boardRef}
          onMoveAttempt={onMoveAttempt}
        />
      )}
    </div>
  );
});

export default Square;
