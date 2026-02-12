import { useState, useCallback } from "react";
import { useRoomStore } from "../store/roomStore";
import { useGameStore } from "../store/gameStore";
import { createRoom, joinRoom } from "../network/gameSocket";
import clsx from "clsx";

/**
 * Lobby — landing screen for creating or joining a game room.
 */
export default function Lobby() {
  const [joinCode, setJoinCode] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);

  const roomId = useRoomStore((s) => s.roomId);
  const playerColor = useRoomStore((s) => s.playerColor);
  const connectionStatus = useRoomStore((s) => s.connectionStatus);
  const error = useRoomStore((s) => s.error);
  const clearError = useRoomStore((s) => s.clearError);

  const isWaiting = roomId && !useRoomStore.getState().opponentConnected;

  const handleCreate = useCallback(() => {
    setIsCreating(true);
    clearError();
    createRoom();
  }, [clearError]);

  const handleJoin = useCallback(() => {
    const code = joinCode.trim().toUpperCase();
    if (!code) return;
    setIsJoining(true);
    clearError();
    joinRoom(code);
  }, [joinCode, clearError]);

  const handleCopyCode = useCallback(() => {
    if (roomId) {
      navigator.clipboard.writeText(roomId);
    }
  }, [roomId]);

  const handleCopyLink = useCallback(() => {
    if (roomId) {
      const link = `${window.location.origin}?room=${roomId}`;
      navigator.clipboard.writeText(link);
    }
  }, [roomId]);

  // Waiting room (after creating a room, waiting for opponent)
  if (isWaiting) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 stars space-grid">
        <div
          className="glass-card rounded-3xl p-8 max-w-md w-full text-center"
          style={{ animation: "slide-up 0.4s ease-out" }}
        >
          {/* Chess icon */}
          <div
            className="text-5xl mb-6 drop-shadow-[0_0_12px_rgba(139,92,246,0.5)]"
            style={{ animation: "float 3s ease-in-out infinite" }}
          >
            ♟
          </div>

          <h2 className="text-2xl font-bold mb-2 bg-gradient-to-r from-accent to-cyan bg-clip-text text-transparent">
            Waiting for Opponent
          </h2>
          <p className="text-text-secondary mb-6">
            Share the room code with your opponent
          </p>

          {/* Room code */}
          <div className="bg-white/5 border border-accent/20 rounded-2xl p-6 mb-6">
            <p className="text-text-secondary text-xs uppercase tracking-wider mb-2">
              Room Code
            </p>
            <p className="text-3xl font-mono font-bold tracking-[0.3em] text-cyan drop-shadow-[0_0_10px_rgba(34,211,238,0.4)]">
              {roomId}
            </p>
          </div>

          {/* Copy buttons */}
          <div className="flex gap-3 mb-6">
            <button
              onClick={handleCopyCode}
              className={clsx(
                "flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all",
                "bg-white/5 border border-white/10 hover:border-accent/30 hover:bg-white/10 active:scale-[0.98]",
              )}
            >
              Copy Code
            </button>
            <button
              onClick={handleCopyLink}
              className={clsx(
                "flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all",
                "bg-cyan/10 text-cyan border border-cyan/20 hover:bg-cyan/20 hover:border-cyan/40 active:scale-[0.98]",
              )}
            >
              Copy Invite Link
            </button>
          </div>

          {/* Loading spinner */}
          <div className="flex items-center justify-center gap-3 text-text-secondary">
            <div
              className="w-5 h-5 border-2 border-accent/30 border-t-accent rounded-full"
              style={{ animation: "spin-slow 1s linear infinite" }}
            />
            <span className="text-sm">Waiting for player to join...</span>
          </div>

          {/* Playing as */}
          {playerColor && (
            <p className="mt-4 text-text-secondary text-sm">
              You are playing as{" "}
              <span className="font-bold text-cyan">
                {playerColor === "w" ? "White" : "Black"}
              </span>
            </p>
          )}
        </div>
      </div>
    );
  }

  // Main lobby (create or join)
  return (
    <div className="min-h-screen flex items-center justify-center p-4 stars space-grid">
      <div
        className="glass-card rounded-3xl p-8 max-w-md w-full"
        style={{ animation: "slide-up 0.4s ease-out" }}
      >
        {/* Header */}
        <div className="text-center mb-8">
          <div
            className="text-5xl mb-4 drop-shadow-[0_0_16px_rgba(139,92,246,0.6)]"
            style={{ animation: "float 4s ease-in-out infinite" }}
          >
            ♔
          </div>
          <h1 className="text-3xl font-bold mb-2 bg-gradient-to-r from-accent via-cyan to-neon-pink bg-clip-text text-transparent">
            Chess
          </h1>
          <p className="text-text-secondary">
            Play chess with a friend in real-time
          </p>
        </div>

        {/* Connection status */}
        {connectionStatus !== "connected" &&
          connectionStatus !== "disconnected" && (
            <div className="flex items-center justify-center gap-2 mb-4 text-warning text-sm">
              <div
                className="w-4 h-4 border-2 border-warning/30 border-t-warning rounded-full"
                style={{ animation: "spin-slow 1s linear infinite" }}
              />
              Connecting to server...
            </div>
          )}

        {/* Error */}
        {error && (
          <div className="bg-neon-pink/10 border border-neon-pink/20 rounded-xl p-3 mb-4 text-neon-pink text-sm text-center">
            {error}
          </div>
        )}

        {/* Create game */}
        <button
          onClick={handleCreate}
          disabled={isCreating || connectionStatus !== "connected"}
          className={clsx(
            "w-full py-4 rounded-2xl font-bold text-base transition-all mb-4 text-white",
            "btn-neon",
            "disabled:opacity-50 disabled:cursor-not-allowed",
          )}
        >
          {isCreating ? "Creating..." : "Create New Game"}
        </button>

        {/* Divider */}
        <div className="flex items-center gap-4 mb-4">
          <div className="flex-1 h-px bg-gradient-to-r from-transparent via-accent/30 to-transparent" />
          <span className="text-text-secondary text-sm">or</span>
          <div className="flex-1 h-px bg-gradient-to-r from-transparent via-accent/30 to-transparent" />
        </div>

        {/* Join game */}
        <div className="flex gap-3">
          <input
            type="text"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === "Enter" && handleJoin()}
            placeholder="Enter room code"
            maxLength={6}
            className={clsx(
              "flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3",
              "text-center font-mono text-lg tracking-[0.2em] uppercase text-cyan",
              "placeholder:text-text-secondary/50 placeholder:tracking-normal placeholder:text-sm placeholder:font-sans",
              "focus:outline-none focus:border-accent/60 focus:shadow-[0_0_12px_rgba(139,92,246,0.2)] transition-all",
            )}
          />
          <button
            onClick={handleJoin}
            disabled={
              !joinCode.trim() || isJoining || connectionStatus !== "connected"
            }
            className={clsx(
              "px-6 py-3 rounded-xl font-semibold text-sm transition-all",
              "bg-white/5 border border-white/10 hover:border-cyan/40 hover:bg-cyan/10 hover:text-cyan active:scale-[0.98]",
              "disabled:opacity-50 disabled:cursor-not-allowed",
            )}
          >
            {isJoining ? "Joining..." : "Join"}
          </button>
        </div>

        {/* Local play option */}
        <div className="mt-6 text-center">
          <button
            onClick={() => {
              // Start a local game without networking
              useRoomStore.getState().setRoom("LOCAL");
              useRoomStore.getState().setOpponentConnected(true);
              useRoomStore.getState().setPlayerColor(null);
              useGameStore.getState().initGame();
            }}
            className="text-text-secondary text-sm hover:text-cyan transition-colors underline underline-offset-4 decoration-white/20 hover:decoration-cyan/40"
          >
            Play locally (same device)
          </button>
        </div>
      </div>
    </div>
  );
}
