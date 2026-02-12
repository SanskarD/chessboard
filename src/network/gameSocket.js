import socket from "./socket";

/**
 * Game-specific Socket.IO event emitters and listeners.
 * Clean event contract between client and server.
 */

/* ── Emitters ─────────────────────────────────────────────── */

/** Request to create a new game room */
export function createRoom() {
  socket.emit("create-room");
}

/** Request to join an existing room */
export function joinRoom(roomId) {
  socket.emit("join-room", { roomId });
}

/** Send a move to the server for validation */
export function sendMove({ from, to, promotion }) {
  socket.emit("make-move", { from, to, promotion });
}

/** Notify server of resignation */
export function sendResign() {
  socket.emit("resign");
}

/** Request a rematch */
export function sendRematch() {
  socket.emit("request-rematch");
}

/** Request full state sync (after reconnection) */
export function requestSync() {
  socket.emit("request-sync");
}

/* ── Listener Setup ───────────────────────────────────────── */

/**
 * Register all game event listeners. Returns a cleanup function.
 * @param {Object} handlers - Callback map
 */
export function setupGameListeners(handlers) {
  const events = {
    "room-created": handlers.onRoomCreated,
    "player-joined": handlers.onPlayerJoined,
    "move-made": handlers.onMoveMade,
    "invalid-move": handlers.onInvalidMove,
    "game-over": handlers.onGameOver,
    "opponent-disconnected": handlers.onOpponentDisconnected,
    "opponent-reconnected": handlers.onOpponentReconnected,
    "sync-state": handlers.onSyncState,
    "rematch-offered": handlers.onRematchOffered,
    error: handlers.onError,
  };

  // Register all listeners
  for (const [event, handler] of Object.entries(events)) {
    if (handler) {
      socket.on(event, handler);
    }
  }

  // Return cleanup function
  return () => {
    for (const [event, handler] of Object.entries(events)) {
      if (handler) {
        socket.off(event, handler);
      }
    }
  };
}
