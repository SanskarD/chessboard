import { Chess } from "chess.js";

/**
 * ChessEngine — thin wrapper around chess.js providing a clean,
 * UI-friendly API. Isolates all chess.js internals so components
 * never import chess.js directly.
 */
export class ChessEngine {
  constructor(fen) {
    this.game = fen ? new Chess(fen) : new Chess();
  }

  /* ── Board State ─────────────────────────────────────────── */

  /** Returns 8×8 array: each cell is { type, color, square } | null */
  getBoard() {
    return this.game.board();
  }

  /** Current FEN string */
  fen() {
    return this.game.fen();
  }

  /** Load a FEN position */
  loadFen(fen) {
    this.game.load(fen);
  }

  /** Current turn: 'w' or 'b' */
  turn() {
    return this.game.turn();
  }

  /* ── Moves ───────────────────────────────────────────────── */

  /**
   * Get legal moves for a square.
   * @param {string} square - e.g. 'e2'
   * @returns {{ to: string, promotion?: boolean }[]}
   */
  getLegalMoves(square) {
    const moves = this.game.moves({ square, verbose: true });
    return moves.map((m) => ({
      to: m.to,
      promotion: m.promotion ? true : false,
      captured: m.captured || null,
    }));
  }

  /** Get all legal moves for the current turn */
  getAllLegalMoves() {
    return this.game.moves({ verbose: true });
  }

  /**
   * Attempt a move. Returns the move object on success, null on failure.
   * @param {{ from: string, to: string, promotion?: string }} move
   */
  makeMove({ from, to, promotion }) {
    try {
      const result = this.game.move({ from, to, promotion });
      return result;
    } catch {
      return null;
    }
  }

  /** Undo the last move */
  undo() {
    return this.game.undo();
  }

  /**
   * Check if a move from→to requires pawn promotion
   */
  isPromotionMove(from, to) {
    const moves = this.game.moves({ square: from, verbose: true });
    return moves.some((m) => m.to === to && m.promotion);
  }

  /* ── Game Status ─────────────────────────────────────────── */

  inCheck() {
    return this.game.inCheck();
  }

  isCheckmate() {
    return this.game.isCheckmate();
  }

  isStalemate() {
    return this.game.isStalemate();
  }

  isDraw() {
    return this.game.isDraw();
  }

  isGameOver() {
    return this.game.isGameOver();
  }

  /**
   * Returns a status string for the current game state
   */
  getGameStatus() {
    if (this.isCheckmate()) return "checkmate";
    if (this.isStalemate()) return "stalemate";
    if (this.isDraw()) return "draw";
    if (this.inCheck()) return "check";
    return "playing";
  }

  /* ── History & Analysis ──────────────────────────────────── */

  /** Full move history (verbose) */
  history() {
    return this.game.history({ verbose: true });
  }

  /** PGN notation */
  pgn() {
    return this.game.pgn();
  }

  /** Last move { from, to } or null */
  getLastMove() {
    const hist = this.game.history({ verbose: true });
    if (hist.length === 0) return null;
    const last = hist[hist.length - 1];
    return { from: last.from, to: last.to };
  }

  /**
   * Find the square of the king for the given color
   * @param {'w'|'b'} color
   * @returns {string|null} square like 'e1'
   */
  getKingSquare(color) {
    const board = this.game.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece && piece.type === "k" && piece.color === color) {
          return piece.square;
        }
      }
    }
    return null;
  }

  /**
   * Get captured pieces from the move history
   * @returns {{ w: string[], b: string[] }} pieces captured BY each side
   */
  getCapturedPieces() {
    const captured = { w: [], b: [] };
    const hist = this.game.history({ verbose: true });
    for (const move of hist) {
      if (move.captured) {
        // The capturing color captures the opponent's piece
        captured[move.color].push(move.captured);
      }
    }
    return captured;
  }

  /** Reset to initial position */
  reset() {
    this.game.reset();
  }
}
