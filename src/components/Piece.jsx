import { memo } from "react";
import { getPieceImagePath } from "../utils/boardUtils";
import { useDragPiece } from "../hooks/useDragPiece";
import clsx from "clsx";

/**
 * Piece — renders a chess piece image with drag-and-drop support.
 */
const Piece = memo(function Piece({ piece, square, boardRef, onMoveAttempt }) {
  const { onPointerDown, isDragging, canDrag } = useDragPiece(
    square,
    piece,
    boardRef,
    onMoveAttempt,
  );

  const imagePath = getPieceImagePath(piece.type, piece.color);

  return (
    <div
      className={clsx(
        "absolute inset-0 flex items-center justify-center z-10",
        canDrag && "cursor-grab active:cursor-grabbing",
        isDragging && "opacity-30",
      )}
      onPointerDown={onPointerDown}
      style={{ touchAction: "none" }}
    >
      <img
        src={imagePath}
        alt={`${piece.color === "w" ? "White" : "Black"} ${piece.type}`}
        className="w-[85%] h-[85%] pointer-events-none select-none"
        draggable={false}
      />
    </div>
  );
});

export default Piece;
