import { useGameStore } from "../store/gameStore";
import { useRoomStore } from "../store/roomStore";
import MoveHistory from "./MoveHistory";
import CapturedPieces from "./CapturedPieces";
import clsx from "clsx";

/**
 * GameInfo — side panel showing game status, move history,
 * captured pieces, and action buttons.
 */
export default function GameInfo({ onResign, onNewGame }) {
  const turn = useGameStore((s) => s.turn);
  const gameStatus = useGameStore((s) => s.gameStatus);
  const winner = useGameStore((s) => s.winner);
  const inCheck = useGameStore((s) => s.inCheck);
  const history = useGameStore((s) => s.history);

  const playerColor = useRoomStore((s) => s.playerColor);
  const opponentConnected = useRoomStore((s) => s.opponentConnected);
  const roomId = useRoomStore((s) => s.roomId);

  const isMyTurn = playerColor === turn;
  const turnLabel = turn === "w" ? "White" : "Black";

  // Status message
  let statusMessage = "";
  let statusColor = "text-text-primary";

  if (gameStatus === "checkmate") {
    statusMessage = `Checkmate! ${winner === "white" ? "White" : "Black"} wins!`;
    statusColor = "text-neon-pink";
  } else if (gameStatus === "stalemate") {
    statusMessage = "Stalemate — Draw!";
    statusColor = "text-warning";
  } else if (gameStatus === "draw") {
    statusMessage = "Draw!";
    statusColor = "text-warning";
  } else if (gameStatus === "resigned") {
    statusMessage = `${winner === "white" ? "White" : "Black"} wins by resignation!`;
    statusColor = "text-neon-pink";
  } else if (gameStatus === "playing") {
    if (inCheck) {
      statusMessage = `${turnLabel} is in check!`;
      statusColor = "text-neon-pink";
    } else if (playerColor) {
      statusMessage = isMyTurn ? "Your turn" : "Opponent's turn";
      statusColor = isMyTurn ? "text-cyan" : "text-text-secondary";
    } else {
      statusMessage = `${turnLabel}'s turn`;
    }
  } else if (gameStatus === "waiting") {
    statusMessage = "Waiting for opponent...";
    statusColor = "text-text-secondary";
  }

  const isGameActive = gameStatus === "playing";
  const isGameOver = ["checkmate", "stalemate", "draw", "resigned"].includes(
    gameStatus,
  );

  return (
    <div className="glass-card rounded-2xl p-4 lg:p-6 w-full lg:w-80 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold bg-gradient-to-r from-accent to-cyan bg-clip-text text-transparent">Game Info</h2>
        {roomId && (
          <div className="flex items-center gap-2">
            <div
              className={clsx(
                "w-2 h-2 rounded-full",
                opponentConnected
                  ? "bg-success shadow-[0_0_6px_rgba(52,211,153,0.5)]"
                  : "bg-neon-pink shadow-[0_0_6px_rgba(236,72,153,0.5)]",
              )}
            />
            <span className="text-xs text-text-secondary">
              {opponentConnected ? "Connected" : "Disconnected"}
            </span>
          </div>
        )}
      </div>

      {/* Status */}
      <div
        className={clsx(
          "text-center py-3 rounded-xl bg-white/[0.03] border border-white/[0.06]",
          statusColor,
          "font-semibold text-base",
        )}
      >
        {statusMessage}
      </div>

      {/* Turn indicator */}
      {isGameActive && (
        <div className="flex items-center justify-center gap-3">
          <div
            className={clsx(
              "w-8 h-8 rounded-full border-2 transition-all duration-300",
              turn === "w"
                ? "bg-white border-cyan shadow-[0_0_14px_rgba(34,211,238,0.5)] scale-110"
                : "bg-transparent border-white/20",
            )}
          />
          <span className="text-text-secondary text-sm font-medium">vs</span>
          <div
            className={clsx(
              "w-8 h-8 rounded-full border-2 transition-all duration-300",
              turn === "b"
                ? "bg-gray-800 border-accent shadow-[0_0_14px_rgba(139,92,246,0.5)] scale-110"
                : "bg-transparent border-white/20",
            )}
          />
        </div>
      )}

      {/* Player color badge */}
      {playerColor && (
        <div className="text-center">
          <span
            className={clsx(
              "inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border",
              playerColor === "w"
                ? "bg-cyan/10 text-cyan border-cyan/20"
                : "bg-accent/10 text-accent border-accent/20",
            )}
          >
            Playing as {playerColor === "w" ? "White" : "Black"}
          </span>
        </div>
      )}

      {/* Captured pieces */}
      <div className="space-y-1">
        <CapturedPieces color="w" />
        <CapturedPieces color="b" />
      </div>

      {/* Move history */}
      <div>
        <h3 className="text-sm font-semibold text-accent/60 mb-2 uppercase tracking-wider">
          Moves ({history.length})
        </h3>
        <MoveHistory />
      </div>

      {/* Action buttons */}
      <div className="flex flex-col gap-2 mt-auto">
        {isGameActive && (
          <button
            onClick={onResign}
            className={clsx(
              "w-full py-2.5 rounded-xl font-semibold text-sm transition-all",
              "bg-neon-pink/10 text-neon-pink border border-neon-pink/20 hover:bg-neon-pink/20 hover:border-neon-pink/40 active:scale-[0.98]",
            )}
          >
            Resign
          </button>
        )}
        {isGameOver && (
          <button
            onClick={onNewGame}
            className={clsx(
              "w-full py-2.5 rounded-xl font-semibold text-sm transition-all",
              "bg-cyan/10 text-cyan border border-cyan/20 hover:bg-cyan/20 hover:border-cyan/40 active:scale-[0.98]",
            )}
          >
            New Game
          </button>
        )}
      </div>
    </div>
  );
}
