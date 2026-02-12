import { useCallback, useRef } from "react";
import { useUiStore } from "../store/uiStore";
import { useGameStore } from "../store/gameStore";
import { useRoomStore } from "../store/roomStore";
import { coordsToSquare } from "../utils/boardUtils";

/**
 * Custom hook providing pointer-event-based drag-and-drop for chess pieces.
 * Handles both mouse and touch input.
 *
 * @param {string} square - The square this piece is on (e.g. 'e2')
 * @param {{ type: string, color: string }} piece - The piece data
 * @param {React.RefObject} boardRef - Ref to the board container element
 * @param {Function} onMoveAttempt - Callback when a move is attempted: (from, to) => void
 * @returns {{ onPointerDown: Function, isDragging: boolean }}
 */
export function useDragPiece(square, piece, boardRef, onMoveAttempt) {
  const startPos = useRef(null);
  const hasMoved = useRef(false);

  const isDragging = useUiStore(
    (s) => s.isDragging && s.dragPiece?.square === square,
  );
  const setDragging = useUiStore((s) => s.setDragging);
  const updateDragPosition = useUiStore((s) => s.updateDragPosition);
  const clearDrag = useUiStore((s) => s.clearDrag);
  const boardOrientation = useUiStore((s) => s.boardOrientation);

  const turn = useGameStore((s) => s.turn);
  const gameStatus = useGameStore((s) => s.gameStatus);
  const playerColor = useRoomStore((s) => s.playerColor);

  const canDrag = useCallback(() => {
    if (gameStatus !== "playing") return false;
    if (piece.color !== turn) return false;
    // In multiplayer, only allow dragging your own pieces
    if (playerColor && piece.color !== playerColor) return false;
    return true;
  }, [piece.color, turn, playerColor, gameStatus]);

  const onPointerDown = useCallback(
    (e) => {
      if (!canDrag()) return;
      // Only primary button (left click / touch)
      if (e.button !== 0) return;

      e.preventDefault();
      e.stopPropagation();

      const target = e.currentTarget;
      target.setPointerCapture(e.pointerId);

      startPos.current = { x: e.clientX, y: e.clientY };
      hasMoved.current = false;

      setDragging(
        true,
        { square, type: piece.type, color: piece.color },
        {
          x: e.clientX,
          y: e.clientY,
        },
      );

      const onPointerMove = (moveEvent) => {
        hasMoved.current = true;
        updateDragPosition({ x: moveEvent.clientX, y: moveEvent.clientY });
      };

      const onPointerUp = (upEvent) => {
        target.removeEventListener("pointermove", onPointerMove);
        target.removeEventListener("pointerup", onPointerUp);
        target.removeEventListener("pointercancel", onPointerUp);

        try {
          target.releasePointerCapture(upEvent.pointerId);
        } catch {
          // Pointer capture may already be released
        }

        clearDrag();

        if (!boardRef.current) return;

        const boardRect = boardRef.current.getBoundingClientRect();
        const targetSquare = coordsToSquare(
          upEvent.clientX,
          upEvent.clientY,
          boardRect,
          boardOrientation,
        );

        if (targetSquare && targetSquare !== square && hasMoved.current) {
          onMoveAttempt(square, targetSquare);
        }
      };

      target.addEventListener("pointermove", onPointerMove);
      target.addEventListener("pointerup", onPointerUp);
      target.addEventListener("pointercancel", onPointerUp);
    },
    [
      square,
      piece,
      boardRef,
      boardOrientation,
      canDrag,
      setDragging,
      updateDragPosition,
      clearDrag,
      onMoveAttempt,
    ],
  );

  return { onPointerDown, isDragging, canDrag: canDrag() };
}
