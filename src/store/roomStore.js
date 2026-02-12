import { create } from "zustand";

export const useRoomStore = create((set) => ({
  // ── State ──────────────────────────────────────────────
  roomId: null,
  playerColor: null, // 'w' or 'b'
  opponentConnected: false,
  connectionStatus: "disconnected", // disconnected | connecting | connected
  error: null,

  // ── Actions ────────────────────────────────────────────
  setRoom: (roomId) => set({ roomId, error: null }),
  setPlayerColor: (color) => set({ playerColor: color }),
  setOpponentConnected: (connected) => set({ opponentConnected: connected }),
  setConnectionStatus: (status) => set({ connectionStatus: status }),
  setError: (error) => set({ error }),
  clearError: () => set({ error: null }),

  reset: () =>
    set({
      roomId: null,
      playerColor: null,
      opponentConnected: false,
      connectionStatus: "disconnected",
      error: null,
    }),
}));
