import { useCallback } from "react";
import { useGameStore } from "../store/gameStore";
import { useRoomStore } from "../store/roomStore";
import { useUiStore } from "../store/uiStore";
import { sendResign } from "../network/gameSocket";
import Board from "./Board";
import GameInfo from "./GameInfo";
import GameOverModal from "./GameOverModal";
import clsx from "clsx";

/**
 * GameLayout — main game view with board and info panel.
 * Desktop: board centered, info panel on the right.
 * Mobile: board on top, info below.
 */
export default function GameLayout() {
  const gameStatus = useGameStore((s) => s.gameStatus);
  const winner = useGameStore((s) => s.winner);
  const resetGame = useGameStore((s) => s.resetGame);
  const initGame = useGameStore((s) => s.initGame);
  const roomId = useRoomStore((s) => s.roomId);
  const opponentConnected = useRoomStore((s) => s.opponentConnected);
  const flipBoard = useUiStore((s) => s.flipBoard);

  const handleResign = useCallback(() => {
    if (!window.confirm("Are you sure you want to resign?")) return;
    const playerColor = useRoomStore.getState().playerColor;
    const currentTurn = useGameStore.getState().turn;
    const resigningColor = playerColor || currentTurn;
    const winnerColor = resigningColor === "w" ? "black" : "white";
    useGameStore.getState().setGameStatus("resigned", winnerColor);
    if (roomId && roomId !== "LOCAL") {
      sendResign();
    }
  }, [roomId]);

  const handleNewGame = useCallback(() => {
    initGame();
  }, [initGame]);

  const handleBackToLobby = useCallback(() => {
    resetGame();
    useRoomStore.getState().reset();
    useUiStore.getState().clearSelection();
    useUiStore.getState().hidePromotion();
    useUiStore.getState().setBoardOrientation("w");
  }, [resetGame]);

  const isGameOver = ["checkmate", "stalemate", "draw", "resigned"].includes(
    gameStatus,
  );

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 stars space-grid">
      {/* Top bar */}
      <div className="w-full max-w-4xl flex items-center justify-between mb-4">
        <button
          onClick={handleBackToLobby}
          className="text-text-secondary hover:text-cyan transition-colors text-sm flex items-center gap-1"
        >
          <span>←</span> Back to Lobby
        </button>

        {roomId && (
          <div className="flex items-center gap-2">
            <span className="text-text-secondary text-xs">Room:</span>
            <span className="font-mono text-sm text-cyan font-semibold tracking-wider drop-shadow-[0_0_6px_rgba(34,211,238,0.3)]">
              {roomId}
            </span>
          </div>
        )}

        <button
          onClick={flipBoard}
          className="text-text-secondary hover:text-cyan transition-colors text-sm"
          title="Flip board"
        >
          ↕ Flip
        </button>
      </div>

      {/* Disconnect banner */}
      {roomId && !opponentConnected && gameStatus === "playing" && (
        <div className="w-full max-w-4xl mb-3">
          <div className="bg-neon-pink/5 border border-neon-pink/20 rounded-xl px-4 py-2 text-center text-neon-pink text-sm shadow-[0_0_20px_rgba(236,72,153,0.08)]">
            Opponent disconnected. Waiting for reconnection...
          </div>
        </div>
      )}

      {/* Main content */}
      <div
        className={clsx(
          "flex gap-6 items-start",
          "flex-col lg:flex-row",
          "w-full max-w-4xl justify-center",
        )}
      >
        {/* Board */}
        <div className="flex-shrink-0 mx-auto lg:mx-0">
          <Board />
        </div>

        {/* Info panel */}
        <GameInfo onResign={handleResign} onNewGame={handleNewGame} />
      </div>

      {/* Game over modal */}
      {isGameOver && (
        <GameOverModal
          gameStatus={gameStatus}
          winner={winner}
          onNewGame={handleNewGame}
          onBackToLobby={handleBackToLobby}
        />
      )}
    </div>
  );
}
