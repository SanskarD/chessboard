import { useEffect, useRef } from "react";
import socket from "../network/socket";
import { setupGameListeners } from "../network/gameSocket";
import { useGameStore } from "../store/gameStore";
import { useRoomStore } from "../store/roomStore";
import { useUiStore } from "../store/uiStore";

/**
 * useGameSocket — connects socket events to Zustand stores.
 * Sets up all listeners on mount, cleans up on unmount.
 * Handles reconnection logic.
 */
export function useGameSocket() {
  const cleanupRef = useRef(null);

  useEffect(() => {
    // Connect socket
    socket.connect();
    useRoomStore.getState().setConnectionStatus("connecting");

    // Connection events
    const onConnect = () => {
      useRoomStore.getState().setConnectionStatus("connected");

      // If we were in a room, request sync
      const { roomId } = useRoomStore.getState();
      if (roomId) {
        socket.emit("request-sync", { roomId });
      }
    };

    const onDisconnect = () => {
      useRoomStore.getState().setConnectionStatus("disconnected");
    };

    const onConnectError = (err) => {
      useRoomStore.getState().setConnectionStatus("disconnected");
      useRoomStore.getState().setError("Failed to connect to server");
      console.error("Socket connection error:", err.message);
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);

    // Game event handlers
    const handlers = {
      onRoomCreated: ({ roomId, color }) => {
        useRoomStore.getState().setRoom(roomId);
        useRoomStore.getState().setPlayerColor(color);
        useUiStore.getState().setBoardOrientation(color);
        useGameStore.getState().initGame();
        useGameStore.getState().setGameStatus("waiting");
      },

      onPlayerJoined: ({ color, fen }) => {
        useRoomStore.getState().setOpponentConnected(true);
        if (fen) {
          useGameStore.getState().loadState(fen);
        }
        useGameStore.getState().setGameStatus("playing");
      },

      onMoveMade: ({
        from,
        to,
        promotion,
        fen,
        isCheck,
        isCheckmate,
        isStalemate,
        isDraw,
      }) => {
        const localFen = useGameStore.getState().fen;

        // If local FEN doesn't match server FEN, we need to apply the move
        // (it's from the opponent). If it matches, we already applied it optimistically.
        if (localFen !== fen) {
          useGameStore.getState().applyMove(from, to, promotion);
        }

        // Handle game end states from server
        if (isCheckmate) {
          // Server already validated — trust its result
        } else if (isStalemate) {
          useGameStore.getState().setGameStatus("stalemate");
        } else if (isDraw) {
          useGameStore.getState().setGameStatus("draw");
        }
      },

      onInvalidMove: ({ message }) => {
        // Revert the optimistic move
        const engine = useGameStore.getState().getEngine();
        engine.undo();
        useGameStore.getState().loadState(engine.fen());
        console.warn("Invalid move rejected by server:", message);
      },

      onGameOver: ({ result, winner }) => {
        useGameStore.getState().setGameStatus(result, winner);
      },

      onOpponentDisconnected: () => {
        useRoomStore.getState().setOpponentConnected(false);
      },

      onOpponentReconnected: () => {
        useRoomStore.getState().setOpponentConnected(true);
      },

      onSyncState: ({ fen, history, turn, status }) => {
        useGameStore.getState().loadState(fen, history);
        if (status) {
          useGameStore.getState().setGameStatus(status);
        }
      },

      onRematchOffered: () => {
        // For now, auto-accept rematch
        useGameStore.getState().initGame();
      },

      onError: ({ message }) => {
        useRoomStore.getState().setError(message);
      },
    };

    cleanupRef.current = setupGameListeners(handlers);

    // Handle URL room code (invite link)
    const urlParams = new URLSearchParams(window.location.search);
    const roomFromUrl = urlParams.get("room");
    if (roomFromUrl && !useRoomStore.getState().roomId) {
      // Wait for connection, then auto-join
      const waitAndJoin = () => {
        if (socket.connected) {
          socket.emit("join-room", { roomId: roomFromUrl });
          // Clean URL
          window.history.replaceState({}, "", window.location.pathname);
        } else {
          socket.once("connect", () => {
            socket.emit("join-room", { roomId: roomFromUrl });
            window.history.replaceState({}, "", window.location.pathname);
          });
        }
      };
      waitAndJoin();
    }

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      if (cleanupRef.current) cleanupRef.current();
      socket.disconnect();
    };
  }, []);
}
