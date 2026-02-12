import { Chess } from "chess.js";

/**
 * GameRoom — represents a single chess game between two players.
 * Owns the authoritative chess.js instance for server-side move validation.
 */
export class GameRoom {
  /**
   * @param {string} roomId
   * @param {string} creatorSocketId
   */
  constructor(roomId, creatorSocketId) {
    this.roomId = roomId;
    this.game = new Chess();
    this.status = "waiting"; // waiting | playing | checkmate | stalemate | draw | resigned

    // Players: { socketId → 'w' | 'b' }
    this.players = new Map();
    this.players.set(creatorSocketId, "w");

    // Track socket → player mapping for reconnection
    this.disconnectedPlayers = new Map(); // color → { socketId, timer }

    this.winner = null;
    this.createdAt = Date.now();
  }

  /** Get the number of connected players */
  get playerCount() {
    return this.players.size;
  }

  /** Get the color assigned to a socket */
  getPlayerColor(socketId) {
    return this.players.get(socketId) || null;
  }

  /** Get the socket ID for a given color */
  getSocketByColor(color) {
    for (const [socketId, c] of this.players) {
      if (c === color) return socketId;
    }
    return null;
  }

  /**
   * Add a second player to the room.
   * @param {string} socketId
   * @returns {{ color: string, fen: string } | null}
   */
  addPlayer(socketId) {
    if (this.players.size >= 2) return null;
    if (this.players.has(socketId)) return null;

    this.players.set(socketId, "b");
    this.status = "playing";

    return {
      color: "b",
      fen: this.game.fen(),
    };
  }

  /**
   * Attempt a move. Server-authoritative validation.
   * @param {string} socketId - The player attempting the move
   * @param {{ from: string, to: string, promotion?: string }} move
   * @returns {{ success: boolean, data?: Object, error?: string }}
   */
  makeMove(socketId, { from, to, promotion }) {
    // Verify game is active
    if (this.status !== "playing") {
      return { success: false, error: "Game is not active" };
    }

    // Verify it's this player's turn
    const playerColor = this.getPlayerColor(socketId);
    if (!playerColor) {
      return { success: false, error: "You are not a player in this game" };
    }

    if (playerColor !== this.game.turn()) {
      return { success: false, error: "Not your turn" };
    }

    // Attempt the move
    try {
      const result = this.game.move({ from, to, promotion });

      if (!result) {
        return { success: false, error: "Illegal move" };
      }

      // Check game end conditions
      const isCheckmate = this.game.isCheckmate();
      const isStalemate = this.game.isStalemate();
      const isDraw = this.game.isDraw();
      const isCheck = this.game.inCheck();

      if (isCheckmate) {
        this.status = "checkmate";
        this.winner = playerColor === "w" ? "white" : "black";
      } else if (isStalemate) {
        this.status = "stalemate";
      } else if (isDraw) {
        this.status = "draw";
      }

      return {
        success: true,
        data: {
          from: result.from,
          to: result.to,
          promotion: result.promotion || null,
          san: result.san,
          fen: this.game.fen(),
          turn: this.game.turn(),
          isCheck,
          isCheckmate,
          isStalemate,
          isDraw,
          isGameOver: this.game.isGameOver(),
          status: this.status,
          winner: this.winner,
        },
      };
    } catch (err) {
      return { success: false, error: "Illegal move" };
    }
  }

  /**
   * Handle player resignation.
   * @param {string} socketId
   * @returns {{ winner: string }}
   */
  resign(socketId) {
    const playerColor = this.getPlayerColor(socketId);
    if (!playerColor) return null;

    this.status = "resigned";
    this.winner = playerColor === "w" ? "black" : "white";

    return { result: "resigned", winner: this.winner };
  }

  /**
   * Handle player disconnection.
   * @param {string} socketId
   * @returns {'w'|'b'|null} color of the disconnected player
   */
  handleDisconnect(socketId) {
    const color = this.getPlayerColor(socketId);
    if (!color) return null;

    this.players.delete(socketId);
    this.disconnectedPlayers.set(color, {
      socketId,
      disconnectedAt: Date.now(),
    });

    return color;
  }

  /**
   * Handle player reconnection.
   * @param {string} newSocketId
   * @param {'w'|'b'} color
   * @returns {boolean}
   */
  handleReconnect(newSocketId, color) {
    if (!this.disconnectedPlayers.has(color)) return false;

    this.disconnectedPlayers.delete(color);
    this.players.set(newSocketId, color);

    return true;
  }

  /**
   * Get full game state for sync (reconnection).
   * @returns {Object}
   */
  getFullState() {
    return {
      fen: this.game.fen(),
      history: this.game.history({ verbose: true }),
      turn: this.game.turn(),
      status: this.status,
      winner: this.winner,
    };
  }

  /**
   * Check if the room is empty (all players disconnected).
   */
  isEmpty() {
    return this.players.size === 0;
  }

  /**
   * Check if a color slot is available for reconnection.
   * @param {'w'|'b'} color
   */
  hasDisconnectedPlayer(color) {
    return this.disconnectedPlayers.has(color);
  }
}
