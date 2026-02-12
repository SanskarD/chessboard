import clsx from "clsx";

/**
 * GameOverModal — end-of-game overlay showing the result and actions.
 */
export default function GameOverModal({
  gameStatus,
  winner,
  onNewGame,
  onBackToLobby,
}) {
  if (!["checkmate", "stalemate", "draw", "resigned"].includes(gameStatus)) {
    return null;
  }

  let title = "";
  let subtitle = "";
  let icon = "";

  switch (gameStatus) {
    case "checkmate":
      title = "Checkmate!";
      subtitle = `${winner === "white" ? "White" : "Black"} wins the game`;
      icon = "♚";
      break;
    case "stalemate":
      title = "Stalemate";
      subtitle = "The game is a draw";
      icon = "½";
      break;
    case "draw":
      title = "Draw";
      subtitle = "The game ended in a draw";
      icon = "½";
      break;
    case "resigned":
      title = "Resignation";
      subtitle = `${winner === "white" ? "White" : "Black"} wins by resignation`;
      icon = "⚑";
      break;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
      style={{ animation: "fade-in 0.3s ease-out" }}
    >
      <div
        className="glass-card rounded-3xl p-8 max-w-sm w-full mx-4 text-center border-accent/20"
        style={{ animation: "slide-up 0.3s ease-out" }}
      >
        {/* Icon */}
        <div
          className="text-6xl mb-4 drop-shadow-[0_0_20px_rgba(139,92,246,0.5)]"
          style={{ animation: "float 3s ease-in-out infinite" }}
        >
          {icon}
        </div>

        {/* Title */}
        <h2 className="text-2xl font-bold mb-2 bg-gradient-to-r from-accent to-cyan bg-clip-text text-transparent">
          {title}
        </h2>

        {/* Subtitle */}
        <p className="text-text-secondary mb-6">{subtitle}</p>

        {/* Actions */}
        <div className="flex flex-col gap-3">
          <button
            onClick={onNewGame}
            className={clsx(
              "w-full py-3 rounded-xl font-semibold text-sm transition-all text-white",
              "btn-neon",
            )}
          >
            Play Again
          </button>
          <button
            onClick={onBackToLobby}
            className={clsx(
              "w-full py-3 rounded-xl font-semibold text-sm transition-all",
              "bg-white/5 text-text-primary hover:bg-white/10 active:scale-[0.98]",
              "border border-white/10 hover:border-accent/30",
            )}
          >
            Back to Lobby
          </button>
        </div>
      </div>
    </div>
  );
}
