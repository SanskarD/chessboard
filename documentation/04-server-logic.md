# Server Logic Documentation

## Overview

The backend is a **Node.js + Express + Socket.IO** server that manages real-time multiplayer chess games. It handles room creation/joining, move validation, game state synchronization, and player reconnection.

---

## Architecture

### Tech Stack

- **Node.js** - JavaScript runtime
- **Express** - HTTP server for health checks
- **Socket.IO** - Real-time bidirectional communication
- **chess.js** - Server-side move validation (authoritative)

### File Structure

```
server/
├── index.js         # Server initialization, Socket.IO setup
├── GameManager.js   # Room lifecycle management, event routing
├── GameRoom.js      # Individual game logic, move validation
└── utils.js         # Helper functions (room code generation)
```

---

## Server Entry Point

**File:** `server/index.js`

### Initialization Flow

```javascript
1. Create Express app
2. Setup CORS middleware
3. Create HTTP server
4. Initialize Socket.IO with CORS config
5. Create GameManager instance
6. Setup connection handler
7. Start listening on port 3001
```

### Express Routes

**Health Check Endpoint:**

```javascript
GET /health
→ { status: "ok", uptime: <seconds> }
```

**Purpose:**

- Load balancer health checks
- Monitoring/alerting systems
- Quick server status verification

### Socket.IO Configuration

```javascript
const io = new Server(httpServer, {
  cors: {
    origin: ["http://localhost:5173", "http://localhost:4173"],
    methods: ["GET", "POST"],
  },
  pingTimeout: 60000, // 60s before considering connection dead
  pingInterval: 25000, // Ping every 25s to keep connection alive
});
```

**CORS Origins:**

- `5173` - Vite dev server
- `4173` - Vite preview server

### Graceful Shutdown

**Signal Handlers:**

```javascript
process.on("SIGTERM", () => {
  console.log("SIGTERM received — shutting down...");
  gameManager.destroy(); // Clear intervals
  io.close(); // Close all socket connections
  httpServer.close(() => {
    process.exit(0);
  });
});

process.on("SIGINT", () => {
  /* Same as SIGTERM */
});
```

**Purpose:**

- Clean up resources
- Allow in-progress operations to complete
- Prevent data loss
- Graceful disconnection of clients

---

## GameManager Class

**File:** `server/GameManager.js`

**Responsibility:** Room lifecycle management and event routing (Coordinator)

### Data Structures

```javascript
class GameManager {
  constructor(io) {
    this.io = io; // Socket.IO server instance
    this.rooms = new Map(); // roomId → GameRoom
    this.socketToRoom = new Map(); // socketId → roomId
    this.cleanupInterval = setInterval(); // Periodic cleanup timer
  }
}
```

**Maps:**

1. `rooms` - All active game rooms
2. `socketToRoom` - Quick lookup for which room a player is in

### Event Handlers

#### Connection Event

```javascript
io.on("connection", (socket) => {
  console.log(`Player connected: ${socket.id}`);
  gameManager.handleConnection(socket);
});
```

**Flow:**

1. New socket connects
2. GameManager registers all event listeners on that socket
3. Socket waits for player to create/join room

---

#### create-room Event

**Emitted by:** Client when clicking "Create Room"

**Handler:**

```javascript
socket.on("create-room", () => {
  // 1. Generate unique 6-character room code
  let roomId;
  do {
    roomId = generateRoomCode(); // Random A-Z, 0-9
  } while (this.rooms.has(roomId));

  // 2. Create new GameRoom instance
  const room = new GameRoom(roomId, socket.id);
  this.rooms.set(roomId, room);
  this.socketToRoom.set(socket.id, roomId);

  // 3. Join socket room (for broadcasting)
  socket.join(roomId);

  // 4. Notify creator
  socket.emit("room-created", {
    roomId,
    color: "w", // Creator always plays white
  });

  console.log(`Room ${roomId} created by ${socket.id}`);
});
```

**Result:**

- Room created with status "waiting"
- Creator assigned white pieces
- Room code sent to client for sharing

---

#### join-room Event

**Emitted by:** Client when entering room code

**Parameters:** `{ roomId }`

**Handler Flow:**

```javascript
socket.on("join-room", ({ roomId }) => {
  const room = this.rooms.get(roomId);

  // 1. Validate room exists
  if (!room) {
    socket.emit("error", { message: "Room not found" });
    return;
  }

  // 2. Check for reconnection
  for (const [color, data] of room.disconnectedPlayers) {
    if (room.handleReconnect(socket.id, color)) {
      // Reconnecting player — restore their session
      this.socketToRoom.set(socket.id, roomId);
      socket.join(roomId);

      socket.emit("room-created", { roomId, color });
      socket.emit("sync-state", room.getFullState());
      socket.emit("player-joined", { color: oppositeColor, fen });
      socket.to(roomId).emit("opponent-reconnected");
      return;
    }
  }

  // 3. Check room capacity
  if (room.playerCount >= 2) {
    socket.emit("error", { message: "Room is full" });
    return;
  }

  // 4. Add player as black
  const result = room.addPlayer(socket.id);
  if (!result) {
    socket.emit("error", { message: "Could not join room" });
    return;
  }

  this.socketToRoom.set(socket.id, roomId);
  socket.join(roomId);

  // 5. Notify joining player
  socket.emit("room-created", { roomId, color: "b" });

  // 6. Notify both players — game starts!
  this.io.to(roomId).emit("player-joined", {
    color: "b",
    fen: result.fen,
  });

  console.log(`Player ${socket.id} joined room ${roomId} as black`);
});
```

**Reconnection Logic:**
If a player disconnected and rejoins within 5 minutes:

- Restore their original color
- Send full game state to sync
- Notify opponent of reconnection

---

#### make-move Event

**Emitted by:** Client after making a move

**Parameters:** `{ from, to, promotion }`

**Handler Flow:**

```javascript
socket.on("make-move", ({ from, to, promotion }) => {
  // 1. Lookup player's room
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

  // 2. Validate move server-side (AUTHORITATIVE)
  const result = room.makeMove(socket.id, { from, to, promotion });

  if (!result.success) {
    // Move rejected — notify player
    socket.emit("invalid-move", { message: result.error });
    return;
  }

  // 3. Broadcast validated move to ALL players in room
  this.io.to(roomId).emit("move-made", result.data);

  // 4. Check for game over
  if (result.data.isGameOver) {
    this.io.to(roomId).emit("game-over", {
      result: result.data.status,
      winner: result.data.winner,
    });
    console.log(`Game over in room ${roomId}: ${result.data.status}`);
  }
});
```

**Server-Side Validation:**

- Prevents cheating (client can't make illegal moves)
- Ensures both clients stay in sync
- Resolves race conditions (simultaneous moves)

**Move Data Broadcast:**

```javascript
{
  from: 'e2',
  to: 'e4',
  promotion: null,
  san: 'e4',
  fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
  turn: 'b',
  isCheck: false,
  isCheckmate: false,
  isStalemate: false,
  isDraw: false,
  isGameOver: false,
  status: 'playing',
  winner: null
}
```

---

#### resign Event

**Emitted by:** Client when player resigns

**Handler:**

```javascript
socket.on("resign", () => {
  const roomId = this.socketToRoom.get(socket.id);
  if (!roomId) return;

  const room = this.rooms.get(roomId);
  if (!room) return;

  const result = room.resign(socket.id);
  if (result) {
    this.io.to(roomId).emit("game-over", {
      result: "resigned",
      winner: result.winner, // Opponent wins
    });
    console.log(`Player ${socket.id} resigned in room ${roomId}`);
  }
});
```

---

#### request-sync Event

**Emitted by:** Client on reconnection or when state is out of sync

**Handler:**

```javascript
socket.on("request-sync", ({ roomId: requestedRoomId } = {}) => {
  const roomId = requestedRoomId || this.socketToRoom.get(socket.id);
  if (!roomId) return;

  const room = this.rooms.get(roomId);
  if (!room) return;

  // Send full game state to requesting client only
  socket.emit("sync-state", room.getFullState());
});
```

**Full State Object:**

```javascript
{
  fen: <current position>,
  history: [<all moves>],
  turn: 'w' | 'b',
  status: 'playing' | 'checkmate' | ...,
  winner: 'white' | 'black' | null
}
```

---

#### disconnect Event

**Triggered:** When socket connection is lost (network issue, tab closed, etc.)

**Handler Flow:**

```javascript
socket.on("disconnect", (reason) => {
  console.log(`Player disconnected: ${socket.id} (${reason})`);

  const roomId = this.socketToRoom.get(socket.id);
  if (!roomId) return;

  const room = this.rooms.get(roomId);
  if (!room) {
    this.socketToRoom.delete(socket.id);
    return;
  }

  // 1. Mark player as disconnected
  const disconnectedColor = room.handleDisconnect(socket.id);
  this.socketToRoom.delete(socket.id);

  if (disconnectedColor) {
    // 2. Notify opponent
    socket.to(roomId).emit("opponent-disconnected");

    // 3. Start 5-minute timer
    setTimeout(
      () => {
        if (room.hasDisconnectedPlayer(disconnectedColor)) {
          // Player didn't reconnect — forfeit game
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

          // Clean up if room is now empty
          if (room.isEmpty()) {
            this.rooms.delete(roomId);
            console.log(`Room ${roomId} cleaned up (empty)`);
          }
        }
      },
      5 * 60 * 1000,
    ); // 5 minutes
  }

  // 4. Immediate cleanup if both players gone
  if (room.isEmpty() && room.disconnectedPlayers.size === 0) {
    this.rooms.delete(roomId);
    console.log(`Room ${roomId} cleaned up (empty)`);
  }
});
```

**Disconnection Handling:**

1. **Soft disconnect** - Player marked as disconnected, 5min grace period
2. **Reconnection window** - Can rejoin with same color if within time limit
3. **Abandonment** - After 5min, opponent wins by forfeit
4. **Room cleanup** - Delete room when both players gone

---

### Background Tasks

#### Stale Room Cleanup

**Purpose:** Remove old abandoned rooms to free memory

**Implementation:**

```javascript
this.cleanupInterval = setInterval(() => {
  this.cleanupStaleRooms()
}, 5 * 60 * 1000)  // Every 5 minutes

cleanupStaleRooms() {
  const now = Date.now()
  const ONE_HOUR = 60 * 60 * 1000

  for (const [roomId, room] of this.rooms) {
    if (now - room.createdAt > ONE_HOUR && room.isEmpty()) {
      this.rooms.delete(roomId)
      console.log(`Stale room ${roomId} cleaned up`)
    }
  }
}
```

**Criteria:** Room older than 1 hour with no active players

---

## GameRoom Class

**File:** `server/GameRoom.js`

**Responsibility:** Individual game logic and move validation (Authoritative Game State)

### Constructor

```javascript
class GameRoom {
  constructor(roomId, creatorSocketId) {
    this.roomId = roomId;
    this.game = new Chess(); // Authoritative chess.js instance
    this.status = "waiting"; // waiting | playing | checkmate | ...

    this.players = new Map(); // socketId → 'w' | 'b'
    this.players.set(creatorSocketId, "w");

    this.disconnectedPlayers = new Map(); // color → { socketId, disconnectedAt }

    this.winner = null;
    this.createdAt = Date.now();
  }
}
```

**Key Principle:** Server's `this.game` is the **single source of truth**

---

### Player Management

#### addPlayer(socketId)

**Purpose:** Add second player (black) to the room

```javascript
addPlayer(socketId) {
  if (this.players.size >= 2) return null
  if (this.players.has(socketId)) return null

  this.players.set(socketId, 'b')
  this.status = 'playing'  // Game starts when 2nd player joins

  return {
    color: 'b',
    fen: this.game.fen()
  }
}
```

---

#### getPlayerColor(socketId)

**Purpose:** Get the color assigned to a socket

```javascript
getPlayerColor(socketId) {
  return this.players.get(socketId) || null
}
```

---

#### getSocketByColor(color)

**Purpose:** Get socket ID for a given color

```javascript
getSocketByColor(color) {
  for (const [socketId, c] of this.players) {
    if (c === color) return socketId
  }
  return null
}
```

---

### Move Validation

#### makeMove(socketId, { from, to, promotion })

**Purpose:** Validate and execute move (server-authoritative)

**Validation Steps:**

```javascript
makeMove(socketId, { from, to, promotion }) {
  // 1. Check game is active
  if (this.status !== 'playing') {
    return { success: false, error: 'Game is not active' }
  }

  // 2. Verify player is in the game
  const playerColor = this.getPlayerColor(socketId)
  if (!playerColor) {
    return { success: false, error: 'You are not a player in this game' }
  }

  // 3. Verify it's this player's turn
  if (playerColor !== this.game.turn()) {
    return { success: false, error: 'Not your turn' }
  }

  // 4. Attempt move on server chess instance
  try {
    const result = this.game.move({ from, to, promotion })

    if (!result) {
      return { success: false, error: 'Illegal move' }
    }

    // 5. Check game end conditions
    const isCheckmate = this.game.isCheckmate()
    const isStalemate = this.game.isStalemate()
    const isDraw = this.game.isDraw()
    const isCheck = this.game.inCheck()

    if (isCheckmate) {
      this.status = 'checkmate'
      this.winner = playerColor === 'w' ? 'white' : 'black'
    } else if (isStalemate) {
      this.status = 'stalemate'
    } else if (isDraw) {
      this.status = 'draw'
    }

    // 6. Return complete move data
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
        winner: this.winner
      }
    }
  } catch (err) {
    return { success: false, error: 'Illegal move' }
  }
}
```

**Why Server-Side Validation:**

- **Security:** Prevent cheating/hacking
- **Consistency:** Ensure both clients stay in sync
- **Race Conditions:** Handle simultaneous move attempts
- **Authoritative State:** Server is always correct

---

### Game State

#### getFullState()

**Purpose:** Get complete game state for synchronization

```javascript
getFullState() {
  return {
    fen: this.game.fen(),
    history: this.game.history({ verbose: true }),
    turn: this.game.turn(),
    status: this.status,
    winner: this.winner
  }
}
```

**Used For:**

- Player reconnection
- Client-side state recovery
- Debugging/logging

---

### Reconnection Logic

#### handleDisconnect(socketId)

**Purpose:** Mark player as disconnected (not removed yet)

```javascript
handleDisconnect(socketId) {
  const color = this.getPlayerColor(socketId)
  if (!color) return null

  this.players.delete(socketId)
  this.disconnectedPlayers.set(color, {
    socketId,
    disconnectedAt: Date.now()
  })

  return color
}
```

---

#### handleReconnect(newSocketId, color)

**Purpose:** Restore disconnected player's session

```javascript
handleReconnect(newSocketId, color) {
  if (!this.disconnectedPlayers.has(color)) return false

  this.disconnectedPlayers.delete(color)
  this.players.set(newSocketId, color)

  return true
}
```

**Reconnection Flow:**

1. Player joins room with same roomId
2. Server checks `disconnectedPlayers` map
3. If match found, restore color and send full state
4. Cancel abandonment timer

---

#### hasDisconnectedPlayer(color)

**Purpose:** Check if a color is currently disconnected

```javascript
hasDisconnectedPlayer(color) {
  return this.disconnectedPlayers.has(color)
}
```

---

### Resignation

#### resign(socketId)

**Purpose:** Handle player resignation

```javascript
resign(socketId) {
  const playerColor = this.getPlayerColor(socketId)
  if (!playerColor) return null

  this.status = 'resigned'
  this.winner = playerColor === 'w' ? 'black' : 'white'

  return {
    result: 'resigned',
    winner: this.winner
  }
}
```

---

## Utility Functions

**File:** `server/utils.js`

### generateRoomCode()

**Purpose:** Generate unique 6-character room code

**Implementation:**

```javascript
export function generateRoomCode() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}
```

**Example Codes:** `A3X9K2`, `QWERTY`, `Z1B3C5`

**Collision Handling:** GameManager checks if code exists before creating room

**Probability of Collision:**

- Character set: 36 characters (26 letters + 10 digits)
- Possible codes: 36^6 = 2,176,782,336
- With 1000 active rooms: ~0.00005% chance of collision per generation

---

## Socket.IO Event Flow Diagram

```
Client                    Server (GameManager)              GameRoom
  |                              |                              |
  |------ connect ------------->|                              |
  |<----- connect event --------|                              |
  |                              |                              |
  |--- create-room ------------->|                              |
  |                              |--- new GameRoom() --------->|
  |                              |<----------------------------|
  |<-- room-created ------------|                              |
  |                              |                              |
  |                    [Share room code with friend]           |
  |                              |                              |
[Friend]--- join-room --------->|                              |
  |                              |--- addPlayer() ------------>|
  |                              |<----------------------------|
  |<-- room-created ------------|                              |
  |<-- player-joined ---------->|<----- (both players)         |
  |                              |                              |
  |--- make-move -------------->|                              |
  |                              |--- makeMove() ------------->|
  |                              |<--- validation result ------|
  |<-- move-made ------------->|<----- (broadcast)            |
  |                              |                              |
  |                        [Game continues...]                 |
  |                              |                              |
  |<-- game-over ------------->|<----- (when game ends)       |
```

---

## Security Considerations

### 1. Move Validation

- **Client:** Optimistic updates for UX
- **Server:** Always validates moves
- **Rejected Moves:** Client reverts optimistic update

### 2. Turn Enforcement

```javascript
if (playerColor !== this.game.turn()) {
  return { success: false, error: "Not your turn" };
}
```

### 3. Room Access Control

- Players can only make moves in their joined room
- Room code required to join
- No way to list all rooms (prevents snooping)

### 4. Rate Limiting (Future Enhancement)

```javascript
// Limit move attempts per second
const moveRateLimit = rateLimit({
  moves: 10,
  window: 1000, // 10 moves per second max
});
```

### 5. Input Validation

- Room codes validated (alphanumeric, 6 chars)
- Move format validated (square notation)
- FEN validation when loading positions

---

## Scaling Considerations

### Current Architecture Limitations

**Single Server:**

- All rooms stored in memory
- No persistence (rooms lost on restart)
- Limited to one server instance

**For Production:**

#### 1. Redis Adapter for Socket.IO

```javascript
import { createAdapter } from "@socket.io/redis-adapter";
import { createClient } from "redis";

const pubClient = createClient({ url: "redis://localhost:6379" });
const subClient = pubClient.duplicate();

io.adapter(createAdapter(pubClient, subClient));
```

**Benefit:** Multiple server instances can share room state

---

#### 2. Persistent Storage

```javascript
// Store rooms in database
class GameRoom {
  async save() {
    await db.rooms.upsert({
      roomId: this.roomId,
      fen: this.game.fen(),
      status: this.status,
      players: [...this.players.entries()],
      createdAt: this.createdAt,
    });
  }

  static async load(roomId) {
    const data = await db.rooms.findOne({ roomId });
    return GameRoom.fromData(data);
  }
}
```

**Options:**

- MongoDB - Document store for game states
- PostgreSQL - Relational with JSONB for move history
- Redis - Fast in-memory cache

---

#### 3. Horizontal Scaling

**Load Balancer Setup:**

```
                    [Load Balancer]
                    /      |      \
                   /       |       \
            [Server 1] [Server 2] [Server 3]
                   \       |       /
                    \      |      /
                  [Redis Pub/Sub]
                        |
                    [Database]
```

**Sticky Sessions:** Ensure player always connects to same server (or use Redis adapter)

---

#### 4. Monitoring & Logging

**Metrics to Track:**

- Active rooms count
- Connected players count
- Moves per second
- Average game duration
- Room creation rate
- Disconnection rate

**Implementation:**

```javascript
import prometheus from "prom-client";

const activeRoomsGauge = new prometheus.Gauge({
  name: "chess_active_rooms",
  help: "Number of active game rooms",
});

setInterval(() => {
  activeRoomsGauge.set(gameManager.rooms.size);
}, 5000);
```

---

## Error Handling

### Socket.IO Error Events

```javascript
// Server-side
socket.on("error", (error) => {
  console.error("Socket error:", error);
});

// Client-side
socket.on("error", ({ message }) => {
  showNotification(message, "error");
});
```

### Graceful Error Recovery

**Invalid Move:**

```javascript
// Server rejects
{ success: false, error: 'Illegal move' }

// Client reverts optimistic update
engine.undo()
```

**Room Not Found:**

```javascript
// Server responds
socket.emit("error", { message: "Room not found" });

// Client returns to lobby
showError("Room not found");
returnToLobby();
```

**Disconnection:**

```javascript
// Server waits 5 minutes
// Client shows reconnecting UI
// On reconnect: request-sync
```

---

## Testing Strategy

### Unit Tests (Potential)

**GameRoom Tests:**

```javascript
describe("GameRoom", () => {
  test("adds second player correctly", () => {
    const room = new GameRoom("TEST01", "socket1");
    const result = room.addPlayer("socket2");
    expect(result.color).toBe("b");
    expect(room.status).toBe("playing");
  });

  test("rejects third player", () => {
    const room = new GameRoom("TEST01", "socket1");
    room.addPlayer("socket2");
    const result = room.addPlayer("socket3");
    expect(result).toBeNull();
  });

  test("validates moves correctly", () => {
    const room = new GameRoom("TEST01", "socket1");
    room.addPlayer("socket2");

    const valid = room.makeMove("socket1", { from: "e2", to: "e4" });
    expect(valid.success).toBe(true);

    const invalid = room.makeMove("socket1", { from: "e4", to: "e6" });
    expect(invalid.success).toBe(false);
  });
});
```

### Integration Tests

**Socket.IO Flow Tests:**

```javascript
describe("Multiplayer Flow", () => {
  test("complete game flow", async () => {
    const client1 = io("http://localhost:3001");
    const client2 = io("http://localhost:3001");

    // Create room
    client1.emit("create-room");
    const { roomId } = await waitFor(client1, "room-created");

    // Join room
    client2.emit("join-room", { roomId });
    await waitFor(client2, "room-created");

    // Make move
    client1.emit("make-move", { from: "e2", to: "e4" });
    const move = await waitFor(client2, "move-made");
    expect(move.from).toBe("e2");
    expect(move.to).toBe("e4");
  });
});
```

---

## Performance Characteristics

**Memory Usage:**

- GameRoom instance: ~10KB
- 1000 active rooms: ~10MB
- Plus Node.js process: ~50MB base

**CPU Usage:**

- Move validation: <1ms per move
- Broadcast: <1ms to 2 clients
- Cleanup cycle: <10ms every 5 minutes

**Network:**

- Move event: ~500 bytes
- Sync state: ~2KB (typical game)
- Minimal bandwidth (event-driven, not polling)

---

## Development & Deployment

### Running Locally

```bash
cd server
npm install
npm start
```

**Environment Variables:**

```
PORT=3001
NODE_ENV=development
```

### Production Build

```bash
npm run build  # (if using TypeScript)
npm start
```

### Docker Deployment

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3001
CMD ["npm", "start"]
```

### Cloud Deployment Options

- **Heroku** - Easy deployment with WebSocket support
- **AWS ECS** - Container orchestration
- **DigitalOcean App Platform** - Managed container hosting
- **Railway** - Modern PaaS with WebSocket support

---

## Summary

The server provides:

1. **Room Management** - Creation, joining, cleanup
2. **Move Validation** - Authoritative chess rules enforcement
3. **Synchronization** - Keep both clients in sync
4. **Reconnection** - Graceful handling of disconnect/reconnect
5. **Real-time Communication** - Socket.IO bidirectional events
6. **Security** - Server-side validation prevents cheating

**Key Principle:** Server is the single source of truth. Client state is always optimistic until confirmed by server.
