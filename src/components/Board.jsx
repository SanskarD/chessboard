import { useRef, useCallback, useMemo } from "react";
import { useGameStore } from "../store/gameStore";
import { useUiStore } from "../store/uiStore";
import { useRoomStore } from "../store/roomStore";
import { sendMove } from "../network/gameSocket";
import { FILES, RANKS } from "../utils/boardUtils";
import Square from "./Square";
import DragLayer from "./DragLayer";
import PromotionDialog from "./PromotionDialog";
import clsx from "clsx";

/**
 * Board — renders the 8×8 chessboard with all pieces, highlights,
 * and coordinate labels. Handles click-to-move and drag-to-move.
 */
export default function Board() {
  const boardRef = useRef(null);

  // Game state
  const board = useGameStore((s) => s.board);
  const turn = useGameStore((s) => s.turn);
  const lastMove = useGameStore((s) => s.lastMove);
  const inCheck = useGameStore((s) => s.inCheck);
  const kingSquare = useGameStore((s) => s.kingSquare);
  const gameStatus = useGameStore((s) => s.gameStatus);
  const makeMove = useGameStore((s) => s.makeMove);
  const getLegalMoves = useGameStore((s) => s.getLegalMoves);
  const isPromotionMove = useGameStore((s) => s.isPromotionMove);

  // UI state
  const selectedSquare = useUiStore((s) => s.selectedSquare);
  const legalMoves = useUiStore((s) => s.legalMoves);
  const selectSquare = useUiStore((s) => s.selectSquare);
  const clearSelection = useUiStore((s) => s.clearSelection);
  const showPromotion = useUiStore((s) => s.showPromotion);
  const promotionPending = useUiStore((s) => s.promotionPending);
  const boardOrientation = useUiStore((s) => s.boardOrientation);

  // Room state
  const playerColor = useRoomStore((s) => s.playerColor);
  const roomId = useRoomStore((s) => s.roomId);

  // Legal move targets as a Set for O(1) lookup
  const legalMoveTargets = useMemo(() => {
    const map = new Map();
    legalMoves.forEach((m) => map.set(m.to, m));
    return map;
  }, [legalMoves]);

  /** Execute a move (local + send to server) */
  const executeMove = useCallback(
    (from, to, promotion) => {
      const result = makeMove(from, to, promotion);
      if (result && roomId && roomId !== "LOCAL") {
        sendMove({ from, to, promotion });
      }
      clearSelection();
      return result;
    },
    [makeMove, roomId, clearSelection],
  );

  /** Handle a move attempt (from drag-and-drop or click) */
  const onMoveAttempt = useCallback(
    (from, to) => {
      // Check if this requires promotion
      if (isPromotionMove(from, to)) {
        showPromotion(from, to);
        return;
      }
      executeMove(from, to);
    },
    [isPromotionMove, showPromotion, executeMove],
  );

  /** Handle clicking a square */
  const onSquareClick = useCallback(
    (square) => {
      if (gameStatus !== "playing") return;

      // Find what's on this square
      const boardFlat = board.flat();
      const pieceOnSquare = boardFlat.find((p) => p && p.square === square);

      // If a piece is already selected
      if (selectedSquare) {
        // If clicking the same square, deselect
        if (selectedSquare === square) {
          clearSelection();
          return;
        }

        // If clicking a legal move target, make the move
        if (legalMoveTargets.has(square)) {
          onMoveAttempt(selectedSquare, square);
          return;
        }

        // If clicking own piece, select it instead
        if (pieceOnSquare && pieceOnSquare.color === turn) {
          if (playerColor && pieceOnSquare.color !== playerColor) return;
          const moves = getLegalMoves(square);
          selectSquare(square, moves);
          return;
        }

        // Clicking elsewhere, deselect
        clearSelection();
        return;
      }

      // No piece selected — try to select one
      if (pieceOnSquare && pieceOnSquare.color === turn) {
        if (playerColor && pieceOnSquare.color !== playerColor) return;
        const moves = getLegalMoves(square);
        selectSquare(square, moves);
      }
    },
    [
      board,
      selectedSquare,
      turn,
      playerColor,
      gameStatus,
      legalMoveTargets,
      getLegalMoves,
      selectSquare,
      clearSelection,
      onMoveAttempt,
    ],
  );

  /** Handle promotion piece selection */
  const onPromotionSelect = useCallback(
    (pieceType) => {
      if (!promotionPending) return;
      executeMove(promotionPending.from, promotionPending.to, pieceType);
      useUiStore.getState().hidePromotion();
    },
    [promotionPending, executeMove],
  );

  // Build the board grid, respecting orientation
  const rows = useMemo(() => {
    const result = [];
    for (let r = 0; r < 8; r++) {
      const row = [];
      for (let c = 0; c < 8; c++) {
        const boardRow = boardOrientation === "w" ? r : 7 - r;
        const boardCol = boardOrientation === "w" ? c : 7 - c;

        const piece = board[boardRow]?.[boardCol];
        const file = String.fromCharCode(97 + boardCol);
        const rank = 8 - boardRow;
        const square = `${file}${rank}`;
        const isLight = (boardRow + boardCol) % 2 === 0;

        row.push({
          square,
          piece,
          isLight,
          displayRow: r,
          displayCol: c,
        });
      }
      result.push(row);
    }
    return result;
  }, [board, boardOrientation]);

  // File and rank labels for the current orientation
  const fileLabels = boardOrientation === "w" ? FILES : [...FILES].reverse();
  const rankLabels = boardOrientation === "w" ? [...RANKS].reverse() : RANKS;

  return (
    <div className="relative select-none">
      {/* Board container with labels */}
      <div className="flex items-center gap-0">
        {/* Rank labels (left side) */}
        <div className="flex flex-col mr-1.5">
          {rankLabels.map((rank) => (
            <div
              key={rank}
              className="flex items-center justify-center text-cyan/50 text-xs font-mono font-medium"
              style={{ height: "calc(min(75vw, 75vh, 560px) / 8)" }}
            >
              {rank}
            </div>
          ))}
        </div>

        {/* Board grid */}
        <div className="flex flex-col">
          <div
            ref={boardRef}
            className={clsx(
              "grid grid-cols-8 board-shadow rounded-lg overflow-hidden",
              "w-[min(75vw,75vh,560px)] h-[min(75vw,75vh,560px)]",
            )}
          >
            {rows.flat().map(({ square, piece, isLight }) => (
              <Square
                key={square}
                square={square}
                piece={piece}
                isLight={isLight}
                isSelected={selectedSquare === square}
                isLegalMove={legalMoveTargets.has(square)}
                isLastMove={
                  lastMove &&
                  (lastMove.from === square || lastMove.to === square)
                }
                isCheck={inCheck && kingSquare === square}
                boardRef={boardRef}
                onSquareClick={onSquareClick}
                onMoveAttempt={onMoveAttempt}
              />
            ))}
          </div>

          {/* File labels (bottom) */}
          <div className="flex mt-1.5">
            {fileLabels.map((file) => (
              <div
                key={file}
                className="flex-1 text-center text-cyan/50 text-xs font-mono font-medium"
              >
                {file}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Drag layer */}
      <DragLayer />

      {/* Promotion dialog */}
      {promotionPending && (
        <PromotionDialog
          color={turn}
          onSelect={onPromotionSelect}
          onCancel={() => useUiStore.getState().hidePromotion()}
        />
      )}
    </div>
  );
}
