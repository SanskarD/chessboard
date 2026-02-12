import { create } from "zustand";
import { ChessEngine } from "../engine/ChessEngine";

const engine = new ChessEngine();

export const useGameStore = create((set, get) => ({
  // ── State ──────────────────────────────────────────────
  fen: engine.fen(),
  board: engine.getBoard(),
  turn: engine.turn(),
  history: [],
  lastMove: null,
  gameStatus: "idle", // idle | waiting | playing | checkmate | stalemate | draw
  winner: null,
  inCheck: false,
  kingSquare: null, // square of the king currently in check
  capturedPieces: { w: [], b: [] },

  // ── Internal engine access ─────────────────────────────
  getEngine: () => engine,

  // ── Actions ────────────────────────────────────────────

  /** Initialize / reset the game engine */
  initGame: (fen) => {
    if (fen) {
      engine.loadFen(fen);
    } else {
      engine.reset();
    }
    set({
      fen: engine.fen(),
      board: engine.getBoard(),
      turn: engine.turn(),
      history: [],
      lastMove: null,
      gameStatus: "playing",
      winner: null,
      inCheck: false,
      kingSquare: null,
      capturedPieces: { w: [], b: [] },
    });
  },

  /** Make a move locally (optimistic). Returns the move result or null */
  makeMove: (from, to, promotion) => {
    const result = engine.makeMove({ from, to, promotion });
    if (!result) return null;

    const status = engine.getGameStatus();
    const isInCheck = engine.inCheck();
    let winner = null;

    if (status === "checkmate") {
      // The player who just moved wins
      winner = result.color === "w" ? "white" : "black";
    }

    set({
      fen: engine.fen(),
      board: engine.getBoard(),
      turn: engine.turn(),
      history: engine.history(),
      lastMove: { from: result.from, to: result.to },
      gameStatus: status === "check" ? "playing" : status,
      winner,
      inCheck: isInCheck,
      kingSquare: isInCheck ? engine.getKingSquare(engine.turn()) : null,
      capturedPieces: engine.getCapturedPieces(),
    });

    return result;
  },

  /** Load a full game state from server (e.g. after reconnection) */
  loadState: (fen, historyMoves) => {
    engine.loadFen(fen);
    const status = engine.getGameStatus();
    const isInCheck = engine.inCheck();

    set({
      fen: engine.fen(),
      board: engine.getBoard(),
      turn: engine.turn(),
      history: historyMoves || engine.history(),
      lastMove: engine.getLastMove(),
      gameStatus: status === "check" ? "playing" : status,
      winner: null,
      inCheck: isInCheck,
      kingSquare: isInCheck ? engine.getKingSquare(engine.turn()) : null,
      capturedPieces: engine.getCapturedPieces(),
    });
  },

  /** Apply an opponent's move (received from server) */
  applyMove: (from, to, promotion) => {
    const result = engine.makeMove({ from, to, promotion });
    if (!result) return null;

    const status = engine.getGameStatus();
    const isInCheck = engine.inCheck();
    let winner = null;

    if (status === "checkmate") {
      winner = result.color === "w" ? "white" : "black";
    }

    set({
      fen: engine.fen(),
      board: engine.getBoard(),
      turn: engine.turn(),
      history: engine.history(),
      lastMove: { from: result.from, to: result.to },
      gameStatus: status === "check" ? "playing" : status,
      winner,
      inCheck: isInCheck,
      kingSquare: isInCheck ? engine.getKingSquare(engine.turn()) : null,
      capturedPieces: engine.getCapturedPieces(),
    });

    return result;
  },

  /** Set the game status directly (e.g. from server game-over event) */
  setGameStatus: (status, winner) => {
    set({ gameStatus: status, winner: winner || null });
  },

  /** Get legal moves for a square (delegated to engine) */
  getLegalMoves: (square) => {
    return engine.getLegalMoves(square);
  },

  /** Check if a move is a promotion */
  isPromotionMove: (from, to) => {
    return engine.isPromotionMove(from, to);
  },

  /** Reset everything */
  resetGame: () => {
    engine.reset();
    set({
      fen: engine.fen(),
      board: engine.getBoard(),
      turn: engine.turn(),
      history: [],
      lastMove: null,
      gameStatus: "idle",
      winner: null,
      inCheck: false,
      kingSquare: null,
      capturedPieces: { w: [], b: [] },
    });
  },
}));
