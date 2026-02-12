# Frontend Logic Documentation

## Overview

The frontend is built with **React + Vite** and uses **Zustand** for state management, **Socket.IO** for real-time communication, and **chess.js** for game logic validation.

---

## Architecture

### State Management (Zustand Stores)

The application uses three separate Zustand stores following the single-responsibility principle:

#### 1. **gameStore.js** - Game State & Chess Logic

**Location:** `src/store/gameStore.js`

**Purpose:** Manages the chess game state, move execution, and chess engine integration.

**Key State:**

```javascript
{
  fen: string,              // Current board position in FEN notation
  board: Array<Array>,      // 8×8 board representation
  turn: 'w' | 'b',         // Current turn
  history: Array,           // Complete move history
  lastMove: {from, to},     // Last move coordinates
  gameStatus: string,       // idle | waiting | playing | checkmate | stalemate | draw
  winner: string | null,    // Winner color or null
  inCheck: boolean,         // Whether current player is in check
  kingSquare: string,       // Square of king in check
  capturedPieces: {w: [], b: []} // Pieces captured by each side
}
```

**Key Actions:**

- `initGame(fen?)` - Initialize/reset game with optional FEN position
- `makeMove(from, to, promotion)` - Execute a move locally (optimistic update)
- `applyMove(from, to, promotion)` - Apply opponent's move from server
- `loadState(fen, history)` - Load full game state (used for reconnection)
- `getLegalMoves(square)` - Get legal moves for a piece
- `isPromotionMove(from, to)` - Check if move requires pawn promotion

**Design Pattern:** The store wraps a **ChessEngine** instance (singleton) that provides a clean API over chess.js. Components never import chess.js directly.

---

#### 2. **roomStore.js** - Multiplayer Room State

**Location:** `src/store/roomStore.js`

**Purpose:** Manages room/lobby state and player connection info.

**Key State:**

```javascript
{
  roomId: string | null,           // Current room code
  playerColor: 'w' | 'b' | null,  // Player's assigned color
  opponentConnected: boolean,      // Opponent connection status
  connectionStatus: string,        // disconnected | connecting | connected
  error: string | null             // Connection/room errors
}
```

**Key Actions:**

- `setRoom(roomId)` - Set current room ID
- `setPlayerColor(color)` - Set player's assigned color
- `setOpponentConnected(connected)` - Update opponent status
- `setConnectionStatus(status)` - Update socket connection status
- `reset()` - Clear all room state (leave room)

---

#### 3. **uiStore.js** - UI Interaction State

**Location:** `src/store/uiStore.js`

**Purpose:** Manages ephemeral UI state like piece selection, drag-and-drop, and board orientation.

**Key State:**

```javascript
{
  selectedSquare: string | null,      // Currently selected square
  legalMoves: Array,                  // Legal moves for selected piece
  promotionPending: {from, to} | null, // Pending promotion dialog
  boardOrientation: 'w' | 'b',        // Board orientation
  isDragging: boolean,                 // Drag state
  dragPiece: {square, type, color},   // Piece being dragged
  dragPosition: {x, y}                // Current drag coordinates
}
```

**Key Actions:**

- `selectSquare(square, legalMoves)` - Select a square and highlight moves
- `clearSelection()` - Clear selection and highlights
- `showPromotion(from, to)` - Show promotion dialog
- `flipBoard()` - Toggle board orientation
- `setDragging(isDragging, piece, position)` - Update drag state

---

## Component Structure

### App.jsx - Root Component

**Location:** `src/App.jsx`

**Responsibilities:**

1. Initialize socket connection via `useGameSocket()` hook
2. Determine which view to show (Lobby vs GameLayout)
3. Route based on room state and opponent connection

**Logic:**

```javascript
showGame = roomId exists
           && opponentConnected
           && gameStatus is active

render: showGame ? <GameLayout /> : <Lobby />
```

---

### Lobby.jsx - Room Management

**Location:** `src/components/Lobby.jsx`

**Features:**

- **Create Room**: Generate unique 6-character room code
- **Join Room**: Enter opponent's room code
- **Waiting Room**: Display room code, copy buttons while waiting
- **URL Room Join**: Auto-join from URL query parameter

**States:**

1. **Initial** - Show create/join buttons
2. **Waiting** - After creating, show room code and wait for opponent
3. **Joining** - Loading state when joining a room

**Network Calls:**

- `createRoom()` - Emits "create-room" event
- `joinRoom(code)` - Emits "join-room" event

---

### GameLayout.jsx - Game Container

**Location:** `src/components/GameLayout.jsx`

**Layout Structure:**

```
┌─────────────────────────────┐
│  [Back] [Room Code] [Flip]  │
├─────────────────────────────┤
│  [Disconnect Warning]       │
├──────────┬──────────────────┤
│          │                  │
│  Board   │   Game Info      │
│          │   - Turn         │
│          │   - Captured     │
│          │   - History      │
│          │   - Actions      │
└──────────┴──────────────────┘
```

**Responsibilities:**

- Container for Board and GameInfo components
- Top bar with navigation, room code, flip button
- Resign/New Game actions
- Game over modal trigger
- Opponent disconnection banner

---

### Board.jsx - Chess Board Rendering

**Location:** `src/components/Board.jsx`

**Core Responsibilities:**

1. **Render 8×8 grid** with alternating square colors
2. **Handle interactions**: click-to-move, drag-to-move
3. **Show highlights**: selected square, legal moves, last move, check
4. **Board orientation**: flip for black player's perspective
5. **Coordinate labels**: files (a-h) and ranks (1-8)

**Interaction Flow:**

**Click-to-Move:**

1. Click piece → Select + highlight legal moves
2. Click destination → Execute move
3. Click same square → Deselect

**Drag-to-Move:**

1. Mouse down on piece → Start drag (store piece info)
2. Mouse move → Update drag position
3. Mouse up on valid square → Execute move
4. Escape key → Cancel drag

**Move Validation:**

- Only allow moves for current turn
- Only allow moves if player color matches turn (multiplayer)
- Check for pawn promotion → Show promotion dialog

**Visual Feedback:**

- Last move highlight (both squares)
- Selected square highlight
- Legal move dots/circles
- King square highlight when in check
- Captured piece indicator on destination

---

### Square.jsx - Individual Board Square

**Location:** `src/components/Square.jsx`

**Props:**

```javascript
{
  square: string,           // e.g. "e4"
  piece: {type, color, square} | null,
  isSelected: boolean,
  isLegalMove: boolean,
  isLastMove: boolean,
  isKingInCheck: boolean,
  onClick: function,
  onDragStart: function,
  onDragEnd: function
}
```

**Rendering Logic:**

- Dynamic background color (light/dark squares)
- Overlay effects (selected, legal move, check, last move)
- Piece rendering via chess font or SVG
- Draggable piece handling

---

### Piece.jsx - Chess Piece Component

**Location:** `src/components/Piece.jsx`

**Purpose:** Render individual chess pieces

**Implementation Options:**

1. Unicode chess symbols (♔♕♖♗♘♙)
2. SVG images from `/public/pieces/`
3. CSS background images

**Props:**

```javascript
{
  type: 'k' | 'q' | 'r' | 'b' | 'n' | 'p',
  color: 'w' | 'b',
  isDragging: boolean
}
```

---

### DragLayer.jsx - Custom Drag Preview

**Location:** `src/components/DragLayer.jsx`

**Purpose:** Render dragging piece that follows cursor (outside normal DOM flow)

**Implementation:**

- Position: fixed/absolute
- Transform: translate based on mouse position
- Z-index: high (above board)
- Pointer-events: none (don't interfere with drop detection)

---

### PromotionDialog.jsx - Pawn Promotion UI

**Location:** `src/components/PromotionDialog.jsx`

**Trigger:** When pawn reaches opposite rank

**UI:** Modal with 4 piece choices: Queen, Rook, Bishop, Knight

**Flow:**

1. Move detected as promotion → Show dialog
2. User selects piece → Execute move with promotion parameter
3. Close dialog → Clear promotion pending state

---

### GameInfo.jsx - Side Panel

**Location:** `src/components/GameInfo.jsx`

**Sections:**

1. **Turn Indicator** - Whose turn it is
2. **Game Status** - Check, checkmate, stalemate messages
3. **Captured Pieces** - Visual display by color
4. **Move History** - Scrollable list in algebraic notation
5. **Actions** - Resign, New Game, Copy Room Code

**Display Logic:**

- Highlight current player's turn
- Show check warning
- Disable actions when game over
- Format move history with move numbers

---

### MoveHistory.jsx - Move List Component

**Location:** `src/components/MoveHistory.jsx`

**Format:** Standard chess notation

```
1. e4 e5
2. Nf3 Nc6
3. Bb5 a6
```

**Features:**

- Auto-scroll to latest move
- Click move to jump to position (optional feature)
- Highlight last move

---

### CapturedPieces.jsx - Captured Pieces Display

**Location:** `src/components/CapturedPieces.jsx`

**Display:**

- Group by piece type
- Show count if multiple
- Display for both colors
- Calculate material advantage

**Example:**

```
White captured: ♟×3 ♞ ♝
Black captured: ♙×2 ♘
```

---

### GameOverModal.jsx - Game End Screen

**Location:** `src/components/GameOverModal.jsx`

**Trigger:** When `gameStatus` is checkmate/stalemate/draw/resigned

**Content:**

- Result message (Checkmate, Stalemate, Draw, Resignation)
- Winner announcement
- Game statistics (moves, duration)
- Actions: New Game, Back to Lobby, Share Result

---

## Hooks

### useGameSocket.js - Socket Event Handler

**Location:** `src/hooks/useGameSocket.js`

**Purpose:** Connect Socket.IO events to Zustand stores

**Lifecycle:**

1. **On Mount:** Connect socket, setup all listeners
2. **On Unmount:** Cleanup listeners, disconnect socket
3. **On Reconnect:** Request state sync from server

**Event Handlers:**

**Connection Events:**

- `connect` → Update connection status
- `disconnect` → Update connection status, show reconnecting UI
- `connect_error` → Show error message

**Game Events:**

- `room-created` → Store room ID, player color, init game
- `player-joined` → Mark opponent connected, start game
- `move-made` → Apply opponent's move to board
- `invalid-move` → Revert optimistic move, show error
- `game-over` → Update game status, show winner
- `opponent-disconnected` → Show warning banner
- `opponent-reconnected` → Clear warning, sync state
- `sync-state` → Load full game state (reconnection recovery)

**Optimistic Updates:**
When player makes a move:

1. Update local state immediately (optimistic)
2. Send move to server
3. If server rejects → Revert local state
4. If server accepts → Keep local state, wait for broadcast

---

### useDragPiece.js - Drag Interaction Hook

**Location:** `src/hooks/useDragPiece.js`

**Purpose:** Encapsulate drag-and-drop logic

**State Management:**

- Mouse down → Track starting square, piece info
- Mouse move → Update drag position in uiStore
- Mouse up → Calculate drop square, attempt move
- Escape key → Cancel drag

**Calculations:**

- Convert mouse coordinates to board square
- Handle board orientation (flipped vs normal)
- Validate drop target

---

## Network Layer

### socket.js - Socket.IO Instance

**Location:** `src/network/socket.js`

**Configuration:**

```javascript
io("http://localhost:3001", {
  autoConnect: false, // Manual connection control
  reconnection: true, // Auto-reconnect
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
  timeout: 20000,
});
```

**Export:** Single socket instance used throughout app

---

### gameSocket.js - Socket Event Emitters

**Location:** `src/network/gameSocket.js`

**Purpose:** Provide clean API for emitting socket events

**Functions:**

- `createRoom()` → Emit "create-room"
- `joinRoom(roomId)` → Emit "join-room"
- `sendMove({from, to, promotion})` → Emit "make-move"
- `sendResign()` → Emit "resign"
- `requestSync()` → Emit "request-sync"
- `setupGameListeners(handlers)` → Attach event listeners

**Usage:** Components import these functions instead of socket directly

---

## Data Flow Example

### Making a Move (Multiplayer)

1. **User clicks piece** → `Board.jsx` calls `onSquareClick`
2. **Select square** → `uiStore.selectSquare(square, legalMoves)`
3. **User clicks destination** → `Board.jsx` calls `onMoveAttempt`
4. **Check promotion** → If promotion needed, show dialog, else continue
5. **Local update (optimistic)** → `gameStore.makeMove(from, to, promotion)`
6. **Send to server** → `sendMove({from, to, promotion})`
7. **Server validates** → GameRoom checks legality
8. **Server broadcasts** → `move-made` event to all players
9. **Apply to opponents** → `gameStore.applyMove()` (if FEN differs)
10. **Check game end** → Update status, show modal if game over

### Reconnection Flow

1. **Socket disconnects** → `useGameSocket` detects disconnect event
2. **Socket reconnects** → `connect` event fires
3. **Request sync** → Emit "request-sync" with stored roomId
4. **Server sends state** → `sync-state` event with full game state
5. **Load state** → `gameStore.loadState(fen, history)`
6. **Resume game** → UI updates, reconnection banner clears

---

## Performance Optimizations

1. **Zustand Selectors:** Components subscribe only to needed state slices

   ```javascript
   const turn = useGameStore((s) => s.turn); // Only re-render on turn change
   ```

2. **useMemo for Legal Moves:** Convert array to Map for O(1) lookup

   ```javascript
   const legalMoveTargets = useMemo(
     () => new Map(legalMoves.map((m) => [m.to, m])),
     [legalMoves],
   );
   ```

3. **useCallback for Handlers:** Prevent unnecessary re-renders

   ```javascript
   const onSquareClick = useCallback((square) => {...}, [deps])
   ```

4. **Optimistic Updates:** Show moves immediately, validate later

5. **Socket Event Batching:** Single "move-made" event contains all update info

---

## Error Handling

### Network Errors

- Connection failure → Show retry UI
- Timeout → Auto-reconnect with exponential backoff
- Room not found → Return to lobby with error message
- Invalid move → Revert optimistic update, show toast

### Game Errors

- Illegal move → Highlight error, don't update board
- Promotion missing → Show promotion dialog
- Out of turn → Ignore move attempt
- Opponent disconnected → Wait for reconnection (5min timeout)

### Recovery Strategies

- **Soft reload:** Request sync from server
- **Hard reload:** Rejoin room from localStorage roomId
- **State mismatch:** Server state is source of truth

---

## Build & Development

**Dev Server:**

```bash
npm run dev  # Starts Vite dev server on :5173
```

**Build:**

```bash
npm run build  # Production build to /dist
```

**Preview:**

```bash
npm run preview  # Preview production build
```

**Environment Variables:**

```
VITE_SERVER_URL=http://localhost:3001
```

---

## Key Patterns & Best Practices

1. **Separation of Concerns:**
   - Stores = State
   - Hooks = Side effects
   - Components = Rendering
   - Network = Communication

2. **Single Source of Truth:** Server state is authoritative, client optimistically updates

3. **Defensive Coding:** Always validate moves locally before sending to server

4. **Clean API Boundaries:** ChessEngine wraps chess.js, gameSocket wraps socket.io

5. **Immutable Updates:** Zustand's set() creates new state objects

6. **Type Safety:** Consistent data structures (consider TypeScript upgrade)
