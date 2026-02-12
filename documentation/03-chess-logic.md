# Chess Logic Documentation

## Overview

The chess logic layer provides game rules validation, move generation, and position analysis. It uses **chess.js** library as the underlying engine, wrapped by a custom `ChessEngine` class that provides a clean, application-specific API.

---

## Architecture Philosophy

### Abstraction Layer Pattern

**Problem:** Direct dependency on chess.js throughout the codebase makes it hard to:

- Change chess libraries in the future
- Mock for testing
- Add custom game logic
- Maintain consistent API

**Solution:** ChessEngine wrapper class

```
Components → ChessEngine (wrapper) → chess.js
```

**Benefits:**

- Single source of truth for chess rules
- Consistent error handling
- Simplified API tailored to UI needs
- Easy to extend with custom features

---

## ChessEngine Class

**Location:** `src/engine/ChessEngine.js`

### Initialization

```javascript
// Start from standard position
const engine = new ChessEngine();

// Start from FEN position
const engine = new ChessEngine(
  "rnbqkbnr/pp1ppppp/8/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2",
);
```

---

## Core Methods

### Board State

#### `getBoard()` → 8×8 Array

Returns the current board as a 2D array.

**Structure:**

```javascript
[
  [ {type: 'r', color: 'b', square: 'a8'}, ... ],  // Rank 8
  [ {type: 'p', color: 'b', square: 'a7'}, ... ],  // Rank 7
  ...
  [ {type: 'P', color: 'w', square: 'a2'}, ... ],  // Rank 2
  [ {type: 'R', color: 'w', square: 'a1'}, ... ]   // Rank 1
]
```

**Cell Values:**

- `null` - Empty square
- Object with:
  - `type`: 'k' | 'q' | 'r' | 'b' | 'n' | 'p' (lowercase)
  - `color`: 'w' | 'b'
  - `square`: 'a1' to 'h8'

**Usage:**

```javascript
const board = engine.getBoard();
const piece = board[0][0]; // Bottom-left corner (a1)
```

---

#### `fen()` → string

Returns current position in FEN (Forsyth-Edwards Notation).

**Example:**

```
'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
```

**FEN Components:**

1. Piece placement (rank 8 to rank 1)
2. Active color (w or b)
3. Castling availability (KQkq)
4. En passant target square
5. Halfmove clock (for 50-move rule)
6. Fullmove number

**Usage:**

- Save/load game positions
- Network synchronization
- Debugging
- Position analysis

---

#### `loadFen(fen)` → void

Load a position from FEN string.

**Validation:** Throws error if FEN is invalid

```javascript
try {
  engine.loadFen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
} catch (error) {
  console.error("Invalid FEN:", error.message);
}
```

---

#### `turn()` → 'w' | 'b'

Returns whose turn it is.

```javascript
if (engine.turn() === playerColor) {
  // Player's turn
}
```

---

#### `reset()` → void

Reset to starting position.

```javascript
engine.reset();
// Board is now in initial position
```

---

### Move Generation & Validation

#### `getLegalMoves(square)` → Array<Move>

Get all legal moves for a piece on the given square.

**Returns:**

```javascript
[
  { to: "e4", promotion: false, captured: null },
  { to: "e5", promotion: false, captured: "p" },
  { to: "e8", promotion: true, captured: "r" }, // Promotion capture
];
```

**Move Object:**

- `to`: Destination square
- `promotion`: Whether this move requires promotion
- `captured`: Piece type being captured (or null)

**Example:**

```javascript
const moves = engine.getLegalMoves("e2");
// Returns: [{ to: 'e3', ... }, { to: 'e4', ... }]

// No piece on square → returns []
const emptyvMoves = engine.getLegalMoves("e5"); // []
```

---

#### `getAllLegalMoves()` → Array<VerboseMove>

Get all legal moves for the current player (verbose format from chess.js).

**Returns:**

```javascript
[
  {
    from: "e2",
    to: "e4",
    san: "e4",
    flags: "b", // big pawn (double move)
    piece: "p",
    color: "w",
  },
  // ... more moves
];
```

**Use Cases:**

- Check if player has any legal moves (stalemate detection)
- AI move generation (future)
- Move count for UI

---

#### `makeMove({ from, to, promotion })` → Move | null

Attempt to make a move. Returns move object on success, null on failure.

**Parameters:**

```javascript
{
  from: string,       // Source square (e.g., 'e2')
  to: string,         // Destination square (e.g., 'e4')
  promotion: string   // Optional: 'q' | 'r' | 'b' | 'n'
}
```

**Return Value (on success):**

```javascript
{
  from: 'e2',
  to: 'e4',
  san: 'e4',           // Standard Algebraic Notation
  flags: 'b',          // Move flags
  piece: 'p',
  color: 'w',
  captured: null       // Piece type if capture
}
```

**Example:**

```javascript
// Normal move
const result = engine.makeMove({ from: "e2", to: "e4" });
if (result) {
  console.log("Move successful:", result.san);
} else {
  console.log("Illegal move");
}

// Pawn promotion
const result = engine.makeMove({
  from: "e7",
  to: "e8",
  promotion: "q",
});
```

**Move Flags:**

- `'n'` - Normal move
- `'b'` - Big pawn (2-square advance)
- `'e'` - En passant capture
- `'c'` - Capture
- `'p'` - Promotion
- `'k'` - Kingside castle
- `'q'` - Queenside castle

---

#### `undo()` → Move | null

Undo the last move. Returns the undone move object or null.

**Use Cases:**

- Revert invalid moves
- Undo button (local games)
- Move preview/analysis

```javascript
engine.makeMove({ from: "e2", to: "e4" });
const undone = engine.undo();
// Board is back to previous position
```

**Note:** Cannot undo if no moves have been made.

---

#### `isPromotionMove(from, to)` → boolean

Check if a move requires pawn promotion (without executing it).

**Logic:**

- Pawn moving to 8th/1st rank
- Returns true if ANY promotion is possible (doesn't check if move is legal)

```javascript
if (engine.isPromotionMove("e7", "e8")) {
  // Show promotion dialog
  showPromotionDialog(from, to);
} else {
  // Execute normal move
  engine.makeMove({ from, to });
}
```

---

### Game Status Checks

#### `inCheck()` → boolean

Is the current player in check?

```javascript
if (engine.inCheck()) {
  // Highlight king square
  // Show "Check!" message
}
```

---

#### `isCheckmate()` → boolean

Is the current player checkmated?

```javascript
if (engine.isCheckmate()) {
  const winner = engine.turn() === "w" ? "black" : "white";
  // Game over, declare winner
}
```

---

#### `isStalemate()` → boolean

Is the position a stalemate (player has no legal moves but is not in check)?

```javascript
if (engine.isStalemate()) {
  // Game over, draw
}
```

---

#### `isDraw()` → boolean

Is the game drawn by:

- 50-move rule (no capture or pawn move in 50 moves)
- Threefold repetition
- Insufficient material (K vs K, KB vs K, KN vs K)

```javascript
if (engine.isDraw()) {
  // Game over, draw
}
```

---

#### `isGameOver()` → boolean

Is the game over (checkmate, stalemate, or draw)?

```javascript
if (engine.isGameOver()) {
  // Show game over modal
}
```

---

#### `getGameStatus()` → string

Returns a status string for the current game state.

**Possible Values:**

- `'playing'` - Game in progress
- `'check'` - Current player is in check
- `'checkmate'` - Game over by checkmate
- `'stalemate'` - Game over by stalemate
- `'draw'` - Game over by draw

```javascript
const status = engine.getGameStatus();

switch (status) {
  case "check":
    showMessage("Check!");
    break;
  case "checkmate":
    showGameOver("Checkmate!");
    break;
  case "stalemate":
    showGameOver("Stalemate!");
    break;
  case "draw":
    showGameOver("Draw!");
    break;
}
```

---

### History & Analysis

#### `history()` → Array<VerboseMove>

Get the full move history.

**Returns:**

```javascript
[
  {
    from: "e2",
    to: "e4",
    san: "e4",
    flags: "b",
    piece: "p",
    color: "w",
    captured: null,
  },
  {
    from: "e7",
    to: "e5",
    san: "e5",
    flags: "b",
    piece: "p",
    color: "b",
    captured: null,
  },
  // ... all moves
];
```

**Use Cases:**

- Display move list UI
- Calculate captured pieces
- Export game (PGN)
- Replay moves

---

#### `pgn()` → string

Get the game in PGN (Portable Game Notation) format.

**Example Output:**

```
1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O
```

**Use Cases:**

- Export game
- Share game
- Analysis in chess software

```javascript
const pgnString = engine.pgn();
// Copy to clipboard or download as file
```

---

#### `getLastMove()` → { from, to } | null

Get the last move played (simplified format).

```javascript
const lastMove = engine.getLastMove();
// Returns: { from: 'e2', to: 'e4' } or null
```

**Use Cases:**

- Highlight last move on board
- Animation of last move

---

#### `getKingSquare(color)` → string | null

Find the square where the king of the given color is located.

**Parameters:** `'w'` or `'b'`

```javascript
const whiteKingSquare = engine.getKingSquare("w");
// Returns: 'e1' (or wherever white king is)

if (engine.inCheck()) {
  const kingSquare = engine.getKingSquare(engine.turn());
  highlightSquare(kingSquare, "check");
}
```

---

#### `getCapturedPieces()` → { w: [], b: [] }

Get all captured pieces organized by capturing color.

**Returns:**

```javascript
{
  w: ['p', 'p', 'n', 'b'],  // Pieces captured BY white
  b: ['p', 'r']             // Pieces captured BY black
}
```

**Note:** Array contains piece types, not piece objects.

**Use Cases:**

- Display captured pieces UI
- Calculate material advantage

**Material Value Calculation:**

```javascript
const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9 };

const captured = engine.getCapturedPieces();
const whiteAdvantage = captured.w.reduce((sum, p) => sum + PIECE_VALUES[p], 0);
const blackAdvantage = captured.b.reduce((sum, p) => sum + PIECE_VALUES[p], 0);
const materialDiff = whiteAdvantage - blackAdvantage;
```

---

## Chess Rules Implementation

### Piece Movement

**Pawn:**

- 1 square forward (2 squares from starting position)
- Capture diagonally
- En passant
- Promotion on 8th/1st rank

**Knight:**

- L-shape (2+1 or 1+2 squares)
- Can jump over pieces

**Bishop:**

- Any number of squares diagonally
- Cannot jump pieces

**Rook:**

- Any number of squares horizontally/vertically
- Cannot jump pieces

**Queen:**

- Combination of rook + bishop

**King:**

- 1 square in any direction
- Castling (kingside/queenside)
- Cannot move into check

---

### Special Moves

#### Castling

**Requirements:**

- King and rook haven't moved
- No pieces between king and rook
- King not in check
- King doesn't pass through or land on attacked square

**Notation:**

- Kingside: O-O or 0-0
- Queenside: O-O-O or 0-0-0

**Detection:**

```javascript
const move = engine.makeMove({ from: "e1", to: "g1" });
if (move.flags.includes("k")) {
  // Kingside castle — move rook too (automatic)
}
```

---

#### En Passant

**Trigger:** Pawn moves 2 squares, landing beside opponent's pawn

**Capture:** Opponent can capture "in passing" on next move only

**Detection:**

```javascript
const move = engine.makeMove({ from: "e5", to: "d6" });
if (move.flags.includes("e")) {
  // En passant capture
  // Captured pawn is on d5, not d6
}
```

---

#### Pawn Promotion

**Trigger:** Pawn reaches opposite end of board

**Choices:** Queen, Rook, Bishop, Knight (cannot stay pawn)

**Implementation:**

```javascript
// UI shows promotion dialog
const choice = await showPromotionDialog(); // Returns 'q', 'r', 'b', or 'n'
engine.makeMove({ from: "e7", to: "e8", promotion: choice });
```

**Default:** If promotion parameter omitted, chess.js promotes to queen automatically.

---

### Draw Conditions

#### Stalemate

- Player has no legal moves
- Player is NOT in check
- Automatic draw

#### Threefold Repetition

- Same position occurs 3 times (same piece placement, castling rights, en passant)
- Can be claimed by player (automatic in this implementation via `isDraw()`)

#### 50-Move Rule

- 50 moves (100 half-moves) without a capture or pawn move
- Can be claimed by player (automatic in this implementation)

#### Insufficient Material

- Positions where checkmate is impossible:
  - King vs King
  - King + Bishop vs King
  - King + Knight vs King
  - King + Bishop vs King + Bishop (same color bishops)

**Detection:**

```javascript
if (engine.isDraw()) {
  // One of the above conditions is met
}
```

---

## FEN Position Examples

```javascript
// Starting position
"rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

// After 1.e4
"rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1";

// After 1.e4 e5
"rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2";

// Endgame position
"8/5k2/8/8/8/8/5K2/8 w - - 0 1";
```

---

## Integration with Game Store

The chess engine is used by `gameStore.js` which wraps it with additional application logic:

```javascript
// gameStore.js
import { ChessEngine } from "../engine/ChessEngine";

const engine = new ChessEngine();

export const useGameStore = create((set, get) => ({
  // Expose engine to other parts of app
  getEngine: () => engine,

  makeMove: (from, to, promotion) => {
    const result = engine.makeMove({ from, to, promotion });
    if (!result) return null;

    // Update store with new state
    set({
      fen: engine.fen(),
      board: engine.getBoard(),
      turn: engine.turn(),
      history: engine.history(),
      lastMove: { from: result.from, to: result.to },
      gameStatus: engine.getGameStatus(),
      // ... more updates
    });

    return result;
  },
}));
```

---

## Testing Considerations

### Unit Tests (Potential)

```javascript
describe("ChessEngine", () => {
  let engine;

  beforeEach(() => {
    engine = new ChessEngine();
  });

  test("starts in correct position", () => {
    expect(engine.turn()).toBe("w");
    expect(engine.inCheck()).toBe(false);
  });

  test("makes legal moves", () => {
    const result = engine.makeMove({ from: "e2", to: "e4" });
    expect(result).not.toBeNull();
    expect(result.san).toBe("e4");
    expect(engine.turn()).toBe("b");
  });

  test("rejects illegal moves", () => {
    const result = engine.makeMove({ from: "e2", to: "e5" });
    expect(result).toBeNull();
  });

  test("detects checkmate", () => {
    // Scholar's Mate position
    engine.loadFen(
      "r1bqkb1r/pppp1Qpp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 4",
    );
    expect(engine.isCheckmate()).toBe(true);
  });
});
```

---

## Performance Characteristics

**Move Generation:** O(n) where n = number of pieces

- Typical: ~20-40 legal moves per position
- Complex positions: up to ~200 legal moves

**Move Validation:** O(1) with pre-computed legal moves

**FEN Parsing:** O(64) - constant for board size

**Board Representation:** 8×8 array, updated on every move

**Optimization:**

- Cache legal moves for current position
- Only recalculate on position change
- Use Map for constant-time lookup of legal move targets

---

## Future Enhancements

1. **Move Takebacks** - Multi-level undo
2. **Position Analysis** - Evaluate position strength
3. **Opening Book** - Named opening sequences
4. **Puzzle Mode** - Mate-in-N problems
5. **Time Controls** - Blitz, rapid, classical
6. **Move Suggestions** - Hints for beginners
7. **Export/Import** - Save games as PGN files
8. **Custom Positions** - Setup arbitrary positions
9. **Variants** - Chess960, Crazyhouse, etc.

---

## Common Pitfalls & Solutions

### Pitfall 1: Direct chess.js Import

**Problem:** Components importing chess.js directly

```javascript
// ❌ Bad
import { Chess } from "chess.js";
const game = new Chess();
```

**Solution:** Always use ChessEngine

```javascript
// ✅ Good
const engine = useGameStore((s) => s.getEngine());
const moves = engine.getLegalMoves("e2");
```

---

### Pitfall 2: Forgetting Promotion

**Problem:** Pawn moves to 8th rank without promotion parameter

```javascript
// ❌ Results in auto-promotion to queen
engine.makeMove({ from: "e7", to: "e8" });
```

**Solution:** Always check and prompt for promotion

```javascript
// ✅ Good
if (engine.isPromotionMove(from, to)) {
  const choice = await showPromotionDialog();
  engine.makeMove({ from, to, promotion: choice });
}
```

---

### Pitfall 3: Not Checking Move Result

**Problem:** Assuming move succeeded

```javascript
// ❌ May be null
engine.makeMove({ from, to });
updateUI(); // Updates anyway
```

**Solution:** Check return value

```javascript
// ✅ Good
const result = engine.makeMove({ from, to });
if (result) {
  updateUI(result);
} else {
  showError("Illegal move");
}
```

---

## Summary

The ChessEngine provides a clean, application-specific API over chess.js, handling:

- Move generation and validation
- Position representation (FEN, board array)
- Game status (check, checkmate, draw)
- Move history and analysis
- Special rules (castling, en passant, promotion)

By abstracting chess.js, the codebase remains maintainable, testable, and flexible for future enhancements.
