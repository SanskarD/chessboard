import { create } from "zustand";

export const useUiStore = create((set) => ({
  // ── State ──────────────────────────────────────────────
  selectedSquare: null,
  legalMoves: [], // array of { to, promotion, captured }
  promotionPending: null, // { from, to } or null
  boardOrientation: "w", // 'w' = white at bottom, 'b' = black at bottom
  isDragging: false,
  dragPiece: null, // { square, type, color }
  dragPosition: null, // { x, y }

  // ── Actions ────────────────────────────────────────────
  selectSquare: (square, legalMoves) =>
    set({ selectedSquare: square, legalMoves: legalMoves || [] }),

  clearSelection: () => set({ selectedSquare: null, legalMoves: [] }),

  showPromotion: (from, to) => set({ promotionPending: { from, to } }),

  hidePromotion: () => set({ promotionPending: null }),

  flipBoard: () =>
    set((state) => ({
      boardOrientation: state.boardOrientation === "w" ? "b" : "w",
    })),

  setBoardOrientation: (orientation) => set({ boardOrientation: orientation }),

  setDragging: (isDragging, piece, position) =>
    set({
      isDragging,
      dragPiece: piece || null,
      dragPosition: position || null,
    }),

  updateDragPosition: (position) => set({ dragPosition: position }),

  clearDrag: () =>
    set({ isDragging: false, dragPiece: null, dragPosition: null }),
}));
