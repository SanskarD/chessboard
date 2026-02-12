import { GameRoom } from "./GameRoom.js";
import { generateRoomCode } from "./utils.js";

/**
 * GameManager — manages all active game rooms and routes socket events.
 * Single Responsibility: room lifecycle management and event routing.
 */
export class GameManager {
  constructor(io) {
    this.io = io;
    /** @type {Map<string, GameRoom>} roomId → GameRoom */
    this.rooms = new Map();
    /** @type {Map<string, string>} socketId → roomId */
    this.socketToRoom = new Map();

    // Periodic cleanup of stale rooms (every 5 minutes)
    this.cleanupInterval = setInterval(
      () => this.cleanupStaleRooms(),
      5 * 60 * 1000,
    );
  }

  /**
   * Handle a new socket connection.
   * @param {import('socket.io').Socket} socket
   */
  handleConnection(socket) {
    console.log(`Player connected: ${socket.id}`);

    // ── Create Room ──────────────────────────────────────
    socket.on("create-room", () => {
      // Generate unique room code
      let roomId;
      do {
        roomId = generateRoomCode();
      } while (this.rooms.has(roomId));

      const room = new GameRoom(roomId, socket.id);
      this.rooms.set(roomId, room);
      this.socketToRoom.set(socket.id, roomId);

      socket.join(roomId);

      socket.emit("room-created", {
        roomId,
        color: "w",
      });

      console.log(`Room ${roomId} created by ${socket.id}`);
    });

    // ── Join Room ────────────────────────────────────────
    socket.on("join-room", ({ roomId }) => {
      const room = this.rooms.get(roomId);

      if (!room) {
        socket.emit("error", { message: "Room not found" });
        return;
      }

      // Check for reconnection
      for (const [color, data] of room.disconnectedPlayers) {
        if (room.handleReconnect(socket.id, color)) {
          this.socketToRoom.set(socket.id, roomId);
          socket.join(roomId);

          // Send full state to reconnecting player
          socket.emit("room-created", { roomId, color });
          socket.emit("sync-state", room.getFullState());
          socket.emit("player-joined", {
            color: color === "w" ? "b" : "w",
            fen: room.game.fen(),
          });

          // Notify opponent
          socket.to(roomId).emit("opponent-reconnected");

          console.log(
            `Player ${socket.id} reconnected to room ${roomId} as ${color}`,
          );
          return;
        }
      }

      // Normal join
      if (room.playerCount >= 2) {
        socket.emit("error", { message: "Room is full" });
        return;
      }

      const result = room.addPlayer(socket.id);
      if (!result) {
        socket.emit("error", { message: "Could not join room" });
        return;
      }

      this.socketToRoom.set(socket.id, roomId);
      socket.join(roomId);

      // Notify the joining player
      socket.emit("room-created", { roomId, color: result.color });

      // Notify both players that the game starts
      this.io.to(roomId).emit("player-joined", {
        color: result.color,
        fen: result.fen,
      });

      console.log(
        `Player ${socket.id} joined room ${roomId} as ${result.color}`,
      );
    });

    // ── Make Move ────────────────────────────────────────
    socket.on("make-move", ({ from, to, promotion }) => {
      const roomId = this.socketToRoom.get(socket.id);
      if (!roomId) {
        socket.emit("error", { message: "You are not in a room" });
        return;
      }

      const room = this.rooms.get(roomId);
      if (!room) {
        socket.emit("error", { message: "Room not found" });
        return;
      }

      const result = room.makeMove(socket.id, { from, to, promotion });

      if (!result.success) {
        socket.emit("invalid-move", { message: result.error });
        return;
      }

      // Broadcast the validated move to all players in the room
      this.io.to(roomId).emit("move-made", result.data);

      // If game is over, send game-over event
      if (result.data.isGameOver) {
        this.io.to(roomId).emit("game-over", {
          result: result.data.status,
          winner: result.data.winner,
        });
        console.log(`Game over in room ${roomId}: ${result.data.status}`);
      }
    });

    // ── Resign ───────────────────────────────────────────
    socket.on("resign", () => {
      const roomId = this.socketToRoom.get(socket.id);
      if (!roomId) return;

      const room = this.rooms.get(roomId);
      if (!room) return;

      const result = room.resign(socket.id);
      if (result) {
        this.io.to(roomId).emit("game-over", result);
        console.log(`Player ${socket.id} resigned in room ${roomId}`);
      }
    });

    // ── Request Sync ─────────────────────────────────────
    socket.on("request-sync", ({ roomId: requestedRoomId } = {}) => {
      const roomId = requestedRoomId || this.socketToRoom.get(socket.id);
      if (!roomId) return;

      const room = this.rooms.get(roomId);
      if (!room) return;

      socket.emit("sync-state", room.getFullState());
    });

    // ── Request Rematch ──────────────────────────────────
    socket.on("request-rematch", () => {
      const roomId = this.socketToRoom.get(socket.id);
      if (!roomId) return;

      socket.to(roomId).emit("rematch-offered");
    });

    // ── Disconnect ───────────────────────────────────────
    socket.on("disconnect", (reason) => {
      console.log(`Player disconnected: ${socket.id} (${reason})`);

      const roomId = this.socketToRoom.get(socket.id);
      if (!roomId) return;

      const room = this.rooms.get(roomId);
      if (!room) {
        this.socketToRoom.delete(socket.id);
        return;
      }

      const disconnectedColor = room.handleDisconnect(socket.id);
      this.socketToRoom.delete(socket.id);

      if (disconnectedColor) {
        // Notify remaining player
        socket.to(roomId).emit("opponent-disconnected");

        // Start cleanup timer — remove room after 5 minutes if player doesn't reconnect
        setTimeout(
          () => {
            if (room.hasDisconnectedPlayer(disconnectedColor)) {
              // Player didn't reconnect — end game, clean up
              if (room.status === "playing") {
                const winner = disconnectedColor === "w" ? "black" : "white";
                room.status = "resigned";
                room.winner = winner;
                this.io.to(roomId).emit("game-over", {
                  result: "abandoned",
                  winner,
                });
              }

              room.disconnectedPlayers.delete(disconnectedColor);

              if (room.isEmpty()) {
                this.rooms.delete(roomId);
                console.log(`Room ${roomId} cleaned up (empty)`);
              }
            }
          },
          5 * 60 * 1000,
        );
      }

      // Immediate cleanup if room is completely empty
      if (room.isEmpty() && room.disconnectedPlayers.size === 0) {
        this.rooms.delete(roomId);
        console.log(`Room ${roomId} cleaned up (empty)`);
      }
    });
  }

  /**
   * Clean up rooms older than 1 hour with no active players.
   */
  cleanupStaleRooms() {
    const now = Date.now();
    const ONE_HOUR = 60 * 60 * 1000;

    for (const [roomId, room] of this.rooms) {
      if (now - room.createdAt > ONE_HOUR && room.isEmpty()) {
        this.rooms.delete(roomId);
        console.log(`Stale room ${roomId} cleaned up`);
      }
    }
  }

  /** Shutdown cleanup */
  destroy() {
    clearInterval(this.cleanupInterval);
  }
}
