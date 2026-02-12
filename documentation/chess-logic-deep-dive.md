# Chess Logic - Deep Dive Technical Explanation

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Chess.js Library Integration](#chessjs-library-integration)
3. [Board Representation](#board-representation)
4. [Move Validation System](#move-validation-system)
5. [Piece Movement Rules](#piece-movement-rules)
6. [Special Moves Implementation](#special-moves-implementation)
7. [Game State Detection](#game-state-detection)
8. [FEN Notation Deep Dive](#fen-notation-deep-dive)
9. [Move Flow & Data Structures](#move-flow--data-structures)
10. [Client-Server Synchronization](#client-server-synchronization)
11. [Edge Cases & Error Handling](#edge-cases--error-handling)

---

## Architecture Overview

### The Wrapper Pattern

The chess logic is implemented using a **wrapper pattern** that encapsulates the chess.js library:

```
┌─────────────────────────────────────────────────┐
│              Application Layer                  │
│  (Components, Stores, Server Logic)             │
└────────────────────┬────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────┐
│           ChessEngine (Wrapper)                 │
│  • Simplified API                               │
│  • Application-specific methods                 │
│  • Error handling                               │
│  • Data transformation                          │
└────────────────────┬────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────┐
│              chess.js Library                   │
│  • Core chess rules                             │
│  • Move generation                              │
│  • Position validation                          │
│  • Game state evaluation                        │
└─────────────────────────────────────────────────┘
```

### Why This Pattern?

**Benefits:**

1. **Abstraction** - Components never directly import chess.js
2. **Flexibility** - Can swap chess libraries without changing application code
3. **Simplification** - Expose only needed functionality
4. **Type Safety** - Can add TypeScript types easily
5. **Testing** - Can mock the wrapper for tests
6. **Customization** - Add application-specific logic

**Implementation:**

```javascript
// WRONG ❌ - Direct dependency
import { Chess } from "chess.js";
const game = new Chess();

// CORRECT ✅ - Through wrapper
const engine = useGameStore((s) => s.getEngine());
const moves = engine.getLegalMoves("e2");
```

---

## Chess.js Library Integration

### What is chess.js?

**chess.js** is a JavaScript chess library that provides:

- Complete implementation of chess rules (FIDE standard)
- Move generation and validation
- Position representation (FEN, PGN)
- Game state evaluation
- Move history tracking

**Key Features:**

- Lightweight (~80KB minified)
- Zero dependencies
- Battle-tested (used by chess.com, lichess, etc.)
- Active maintenance

### The chess.js API

The library exposes a `Chess` class with these core methods:

```javascript
const chess = new Chess();

// Board state
chess.board(); // Get 8×8 array
chess.fen(); // Get FEN string
chess.load(fen); // Load position
chess.turn(); // 'w' or 'b'

// Moves
chess.moves(); // Array of SAN strings
chess.moves({ verbose: true }); // Detailed move objects
chess.move("e4"); // Move in SAN
chess.move({ from: "e2", to: "e4" }); // Move in object notation
chess.undo(); // Undo last move

// Game state
chess.inCheck(); // Is current player in check?
chess.isCheckmate(); // Is it checkmate?
chess.isStalemate(); // Is it stalemate?
chess.isDraw(); // Is it a draw?
chess.isGameOver(); // Is game over?

// History
chess.history(); // Array of moves in SAN
chess.history({ verbose: true }); // Detailed move objects
chess.pgn(); // PGN string
```

### How ChessEngine Wraps It

```javascript
export class ChessEngine {
  constructor(fen) {
    // Single chess.js instance
    this.game = fen ? new Chess(fen) : new Chess();
  }

  // Wrap methods with simplified API
  getBoard() {
    return this.game.board();
  }

  makeMove({ from, to, promotion }) {
    try {
      return this.game.move({ from, to, promotion });
    } catch {
      return null; // Convert exception to null for easier handling
    }
  }

  // Add custom methods
  getKingSquare(color) {
    // Custom logic not in chess.js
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
}
```

---

## Board Representation

### Internal Representation (chess.js)

Chess.js maintains the board as:

1. **Bitboards** (internal) - Highly efficient binary representation
2. **Mailbox array** (exposed) - 8×8 array for easy access

### The board() Method

When you call `engine.getBoard()`, you get:

```javascript
[
  // Rank 8 (index 0)
  [
    { type: "r", color: "b", square: "a8" },
    { type: "n", color: "b", square: "b8" },
    { type: "b", color: "b", square: "c8" },
    { type: "q", color: "b", square: "d8" },
    { type: "k", color: "b", square: "e8" },
    { type: "b", color: "b", square: "f8" },
    { type: "n", color: "b", square: "g8" },
    { type: "r", color: "b", square: "h8" },
  ],
  // Rank 7 (index 1)
  [
    { type: "p", color: "b", square: "a7" },
    { type: "p", color: "b", square: "b7" },
    // ... etc
  ],
  // Ranks 6-3 (indices 2-5) - empty squares
  [null, null, null, null, null, null, null, null],
  // ... more ranks
  // Rank 1 (index 7)
  [
    { type: "R", color: "w", square: "a1" },
    { type: "N", color: "w", square: "b1" },
    // ... etc
  ],
];
```

### Piece Type Codes

```javascript
'k' = King
'q' = Queen
'r' = Rook
'b' = Bishop
'n' = Knight (N is used in notation to avoid confusion with King)
'p' = Pawn
```

**Color Codes:**

```javascript
'w' = White
'b' = Black
```

### Square Notation

Squares use **algebraic notation**:

- **Files** (columns): a-h (left to right)
- **Ranks** (rows): 1-8 (bottom to top, from white's perspective)

```
  a  b  c  d  e  f  g  h
8 ♜ ♞ ♝ ♛ ♚ ♝ ♞ ♜  8
7 ♟ ♟ ♟ ♟ ♟ ♟ ♟ ♟  7
6 ·  ·  ·  ·  ·  ·  ·  ·  6
5 ·  ·  ·  ·  ·  ·  ·  ·  5
4 ·  ·  ·  ·  ·  ·  ·  ·  4
3 ·  ·  ·  ·  ·  ·  ·  ·  3
2 ♙ ♙ ♙ ♙ ♙ ♙ ♙ ♙  2
1 ♖ ♘ ♗ ♕ ♔ ♗ ♘ ♖  1
  a  b  c  d  e  f  g  h
```

### Array Index to Square Conversion

```javascript
// board[rank][file] → square notation
function indexToSquare(rank, file) {
  const files = ["a", "b", "c", "d", "e", "f", "g", "h"];
  const ranks = ["8", "7", "6", "5", "4", "3", "2", "1"];
  return files[file] + ranks[rank];
}

// Examples:
// board[0][0] = 'a8' (top-left)
// board[0][7] = 'h8' (top-right)
// board[7][0] = 'a1' (bottom-left)
// board[7][7] = 'h1' (bottom-right)
```

### Square to Array Index Conversion

```javascript
function squareToIndex(square) {
  const file = square.charCodeAt(0) - "a".charCodeAt(0); // 0-7
  const rank = 8 - parseInt(square[1]); // 0-7
  return { rank, file };
}

// Examples:
// 'e4' → { rank: 4, file: 4 }
// 'a8' → { rank: 0, file: 0 }
// 'h1' → { rank: 7, file: 7 }
```

---

## Move Validation System

### Move Generation Algorithm

When you call `getLegalMoves('e2')`, here's what happens:

1. **Get all pseudo-legal moves** for the piece on e2
2. **Filter for legality** - Remove moves that leave king in check
3. **Return move list** with metadata

```javascript
getLegalMoves(square) {
  // chess.js does the heavy lifting
  const moves = this.game.moves({ square, verbose: true })

  // Transform to our simplified format
  return moves.map(m => ({
    to: m.to,
    promotion: m.promotion ? true : false,
    captured: m.captured || null
  }))
}
```

### Verbose Move Object

chess.js returns detailed move information:

```javascript
{
  color: 'w',           // Color of piece moved
  from: 'e2',           // Starting square
  to: 'e4',             // Destination square
  flags: 'b',           // Move flags (see below)
  piece: 'p',           // Type of piece moved
  san: 'e4',            // Standard Algebraic Notation
  captured: undefined,  // Captured piece type (if any)
  promotion: undefined  // Promotion piece type (if any)
}
```

### Move Flags

The `flags` field contains move characteristics:

```javascript
'n' = Normal move
'b' = Big pawn (pawn advances two squares)
'e' = En passant capture
'c' = Capture
'p' = Promotion
'k' = Kingside castling
'q' = Queenside castling
```

Multiple flags can be combined (bitwise):

- `'cp'` = Capture with promotion
- `'pc'` = Promotion with capture (same thing)

### Move Validation Process

```javascript
makeMove({ from, to, promotion }) {
  try {
    // chess.js validates:
    // 1. Is there a piece on 'from'?
    // 2. Does that piece belong to the current player?
    // 3. Is the move pseudo-legal for that piece type?
    // 4. Does the move leave the king in check?
    // 5. Is promotion required/valid?

    const result = this.game.move({ from, to, promotion })

    if (!result) {
      return null  // Invalid move
    }

    return result  // Valid move with metadata

  } catch (error) {
    // chess.js throws on invalid moves
    return null
  }
}
```

### Validation Checks in Detail

#### 1. Piece Ownership Check

```javascript
// Is there a piece on the source square that belongs to current player?
const piece = board[fromRank][fromFile];
if (!piece || piece.color !== currentTurn) {
  return INVALID;
}
```

#### 2. Piece-Specific Movement

Each piece type has movement rules:

**Pawn:**

```javascript
// White pawn
if (color === "w") {
  // Forward 1 square (if empty)
  if (
    toRank === fromRank - 1 &&
    toFile === fromFile &&
    !board[toRank][toFile]
  ) {
    valid = true;
  }
  // Forward 2 squares from starting rank (if both squares empty)
  if (
    fromRank === 6 &&
    toRank === 4 &&
    toFile === fromFile &&
    !board[5][toFile] &&
    !board[4][toFile]
  ) {
    valid = true;
  }
  // Diagonal capture
  if (toRank === fromRank - 1 && Math.abs(toFile - fromFile) === 1) {
    if (board[toRank][toFile] && board[toRank][toFile].color === "b") {
      valid = true;
    }
    // En passant special case
    if (enPassantSquare === to) {
      valid = true;
    }
  }
}
```

**Knight:**

```javascript
// L-shaped moves: 2 squares in one direction, 1 in perpendicular
const rankDiff = Math.abs(toRank - fromRank);
const fileDiff = Math.abs(toFile - fromFile);

if ((rankDiff === 2 && fileDiff === 1) || (rankDiff === 1 && fileDiff === 2)) {
  // Destination must be empty or contain opponent's piece
  if (!board[toRank][toFile] || board[toRank][toFile].color !== piece.color) {
    valid = true;
  }
}
```

**Bishop:**

```javascript
// Diagonal moves only
const rankDiff = Math.abs(toRank - fromRank);
const fileDiff = Math.abs(toFile - fromFile);

if (rankDiff === fileDiff && rankDiff > 0) {
  // Check path is clear
  const rankStep = (toRank - fromRank) / rankDiff;
  const fileStep = (toFile - fromFile) / fileDiff;

  let currentRank = fromRank + rankStep;
  let currentFile = fromFile + fileStep;

  while (currentRank !== toRank) {
    if (board[currentRank][currentFile] !== null) {
      return INVALID; // Path blocked
    }
    currentRank += rankStep;
    currentFile += fileStep;
  }

  // Destination must be empty or capturable
  if (!board[toRank][toFile] || board[toRank][toFile].color !== piece.color) {
    valid = true;
  }
}
```

**Rook:**

```javascript
// Horizontal or vertical moves only
if (
  (fromRank === toRank && fromFile !== toFile) ||
  (fromRank !== toRank && fromFile === toFile)
) {
  // Check path is clear (similar to bishop)
  valid = pathIsClear() && destinationIsValid();
}
```

**Queen:**

```javascript
// Combination of rook + bishop
valid = rookMovement() || bishopMovement();
```

**King:**

```javascript
// One square in any direction
const rankDiff = Math.abs(toRank - fromRank);
const fileDiff = Math.abs(toFile - fromFile);

if (rankDiff <= 1 && fileDiff <= 1 && rankDiff + fileDiff > 0) {
  // Destination must not be attacked by opponent
  if (!isSquareAttacked(to, opponentColor)) {
    valid = true;
  }
}

// Castling (special case)
if (isCastling(from, to)) {
  valid = validateCastling();
}
```

#### 3. King Safety Check

After a move is attempted, verify the king is not in check:

```javascript
function isKingSafe(board, color) {
  const kingSquare = findKing(board, color);

  // Check if any opponent piece can attack the king
  for (let piece of getOpponentPieces(board, color)) {
    if (canAttack(piece, kingSquare, board)) {
      return false;
    }
  }

  return true;
}
```

This is why moves that expose your king to check are illegal.

---

## Piece Movement Rules

### Detailed Movement Mechanics

#### Pawn - The Most Complex Piece

**Basic Movement:**

```javascript
// Starting position
if (rank === (color === "w" ? 6 : 1)) {
  // Can move 1 or 2 squares forward
  canMove1Square = true;
  canMove2Squares = pathIsClear();
} else {
  // Can only move 1 square forward
  canMove1Square = true;
}
```

**Capture Rules:**

```javascript
// Pawns capture diagonally
function pawnCanCapture(from, to, board) {
  const fileDiff = Math.abs(toFile - fromFile);
  const rankDiff = color === "w" ? fromRank - toRank : toRank - fromRank;

  if (fileDiff === 1 && rankDiff === 1) {
    const target = board[toRank][toFile];

    // Normal capture
    if (target && target.color !== color) {
      return true;
    }

    // En passant
    if (to === enPassantSquare) {
      return true;
    }
  }

  return false;
}
```

**En Passant Detailed:**

```javascript
// Setup: Opponent pawn just moved 2 squares
// Move 1: White pawn e2 → e4
if (piece === "p" && Math.abs(fromRank - toRank) === 2) {
  // Set en passant target square (the square behind the pawn)
  enPassantSquare = color === "w" ? "e3" : "e6";
}

// Move 2: Black pawn d4 can capture en passant to e3
if (to === enPassantSquare) {
  // Remove pawn from e4 (not e3!)
  const capturedSquare = color === "w" ? "e5" : "e4";
  board[capturedSquare] = null;
}

// En passant is only valid for ONE move
// After any other move, reset enPassantSquare
```

**Promotion:**

```javascript
// When pawn reaches opposite end
if (piece === "p") {
  const promotionRank = color === "w" ? 0 : 7;

  if (toRank === promotionRank) {
    // MUST promote to q, r, b, or n
    if (!promotion || !["q", "r", "b", "n"].includes(promotion)) {
      return INVALID;
    }

    // Replace pawn with chosen piece
    board[toRank][toFile] = {
      type: promotion,
      color: color,
      square: to,
    };
  }
}
```

#### Castling - Kingside and Queenside

**Requirements:**

```javascript
function canCastle(color, side) {
  // 1. King hasn't moved
  if (kingHasMoved[color]) return false;

  // 2. Rook hasn't moved
  const rook = side === "k" ? "h" : "a";
  if (rookHasMoved[color][rook]) return false;

  // 3. No pieces between king and rook
  const squares = side === "k" ? ["f", "g"] : ["b", "c", "d"];
  for (let sq of squares) {
    if (board[sq + rank] !== null) return false;
  }

  // 4. King not in check
  if (isCheck(color)) return false;

  // 5. King doesn't pass through check
  const kingPath = side === "k" ? ["f1", "g1"] : ["d1", "c1"];
  for (let sq of kingPath) {
    if (isSquareAttacked(sq, opponentColor)) return false;
  }

  // 6. King doesn't land in check
  const finalSquare = side === "k" ? "g1" : "c1";
  if (isSquareAttacked(finalSquare, opponentColor)) return false;

  return true;
}
```

**Kingside Castling (O-O):**

```javascript
// White: e1 → g1, h1 → f1
// Black: e8 → g8, h8 → f8

if (from === "e1" && to === "g1") {
  // Move king
  board["g1"] = { type: "k", color: "w", square: "g1" };
  board["e1"] = null;

  // Move rook
  board["f1"] = { type: "r", color: "w", square: "f1" };
  board["h1"] = null;
}
```

**Queenside Castling (O-O-O):**

```javascript
// White: e1 → c1, a1 → d1
// Black: e8 → c8, a8 → d8

if (from === "e1" && to === "c1") {
  // Move king
  board["c1"] = { type: "k", color: "w", square: "c1" };
  board["e1"] = null;

  // Move rook (travels 3 squares!)
  board["d1"] = { type: "r", color: "w", square: "d1" };
  board["a1"] = null;
}
```

---

## Special Moves Implementation

### Implementation Details

#### En Passant State Tracking

```javascript
class ChessEngine {
  constructor() {
    this.game = new Chess();
    // En passant state is internal to chess.js
  }

  // chess.js automatically tracks en passant
  // It's encoded in the FEN string
}

// FEN includes en passant square:
// "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1"
//                                                      ^^
//                                                en passant square
```

#### Promotion Dialog Flow

```javascript
// 1. User tries to move pawn to last rank
isPromotionMove(from, to) {
  const moves = this.game.moves({ square: from, verbose: true })
  return moves.some(m => m.to === to && m.promotion)
}

// 2. UI shows promotion dialog
if (engine.isPromotionMove('e7', 'e8')) {
  const choice = await showPromotionDialog()  // 'q', 'r', 'b', 'n'
  engine.makeMove({ from: 'e7', to: 'e8', promotion: choice })
}

// 3. chess.js applies promotion
this.game.move({ from: 'e7', to: 'e8', promotion: 'q' })
```

#### Castling Rights Tracking

chess.js tracks castling rights in the FEN:

```
"rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
                                              ^^^^
                                         Castling rights

K = White kingside
Q = White queenside
k = Black kingside
q = Black queenside
"-" = No castling available
```

When king or rook moves, rights are automatically revoked:

```javascript
// After white moves king e1 → e2
"rnbqkbnr/pppppppp/8/8/8/8/PPPP1PPP/RNBQK1NR b kq - 0 1"
                                             ^^
                                    White lost both castling rights
```

---

## Game State Detection

### Check Detection

```javascript
inCheck() {
  return this.game.inCheck()
}

// Internal logic:
function isInCheck(board, color) {
  const kingSquare = findKing(board, color)

  // Check if any opponent piece attacks the king
  for (let piece of getOpponentPieces(board, color)) {
    if (canPieceAttackSquare(piece, kingSquare, board)) {
      return true
    }
  }

  return false
}
```

### Checkmate vs Stalemate

```javascript
isCheckmate() {
  // King is in check AND no legal moves
  return this.game.isCheckmate()
}

isStalemate() {
  // King is NOT in check BUT no legal moves
  return this.game.isStalemate()
}

// Implementation detail:
function isCheckmate(board, color) {
  if (!isInCheck(board, color)) return false

  const legalMoves = getAllLegalMoves(board, color)
  return legalMoves.length === 0
}

function isStalemate(board, color) {
  if (isInCheck(board, color)) return false

  const legalMoves = getAllLegalMoves(board, color)
  return legalMoves.length === 0
}
```

### Draw Conditions

#### 1. Insufficient Material

```javascript
isDraw() {
  return this.game.isDraw()
}

// Insufficient material examples:
// K vs K
// K+B vs K
// K+N vs K
// K+B vs K+B (same colored bishops)

function hasInsufficientMaterial(board) {
  const pieces = getAllPieces(board)

  // Only kings
  if (pieces.length === 2) return true

  // King + minor piece vs King
  if (pieces.length === 3) {
    const minorPieces = pieces.filter(p => p.type === 'b' || p.type === 'n')
    if (minorPieces.length === 1) return true
  }

  // Both sides have only king + same-color bishop
  if (pieces.length === 4) {
    const bishops = pieces.filter(p => p.type === 'b')
    if (bishops.length === 2) {
      // Check if bishops are on same color squares
      const squareColors = bishops.map(b => getSquareColor(b.square))
      if (squareColors[0] === squareColors[1]) return true
    }
  }

  return false
}
```

#### 2. Fifty-Move Rule

```javascript
// No capture or pawn move in last 50 moves (100 half-moves)

// Tracked in FEN:
"8/8/8/8/8/8/8/8 w - - 42 50"
               ^^
        Halfmove clock

function isFiftyMoveRule(halfmoveClock) {
  return halfmoveClock >= 100
}

// Reset to 0 on any pawn move or capture
```

#### 3. Threefold Repetition

```javascript
// Same position occurs 3 times

function isThreefoldRepetition(positionHistory) {
  const positionCounts = new Map();

  for (let fen of positionHistory) {
    // Only compare position part, not move counters
    const position = fen.split(" ").slice(0, 4).join(" ");

    positionCounts.set(position, (positionCounts.get(position) || 0) + 1);

    if (positionCounts.get(position) >= 3) {
      return true;
    }
  }

  return false;
}
```

---

## FEN Notation Deep Dive

### FEN Structure

FEN (Forsyth-Edwards Notation) has 6 fields separated by spaces:

```
rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1
└─────────────────┬──────────────────────┘ │  │  │ │ │
                  │                        │  │  │ │ └─ Fullmove number
                  │                        │  │  │ └─── Halfmove clock
                  │                        │  │  └───── En passant square
                  │                        │  └──────── Castling rights
                  │                        └─────────── Active color
                  └──────────────────────────────────── Piece placement
```

### Field 1: Piece Placement

```
rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR
```

- Ranks separated by `/`
- Rank 8 first, rank 1 last
- Numbers = empty squares
- Lowercase = black pieces
- Uppercase = white pieces

**Examples:**

```javascript
'rnbqkbnr' → ♜♞♝♛♚♝♞♜ (8 black pieces)
'8'        → □□□□□□□□ (8 empty squares)
'2p5'      → □□♟□□□□□ (2 empty, pawn, 5 empty)
'r1bqkbnr' → ♜□♝♛♚♝♞♜ (rook, empty, pieces...)
```

### Field 2: Active Color

```
w = White to move
b = Black to move
```

### Field 3: Castling Rights

```
K = White can castle kingside
Q = White can castle queenside
k = Black can castle kingside
q = Black can castle queenside
- = No castling available

Examples:
"KQkq" = All castling available
"Kq"   = White kingside, Black queenside only
"-"    = No castling for either side
```

### Field 4: En Passant Square

```
- = No en passant available
e3 = Pawn just moved to e4, can be captured en passant on e3
e6 = Pawn just moved to e5, can be captured en passant on e6
```

Only set immediately after a 2-square pawn move.

### Field 5: Halfmove Clock

```
Number of halfmoves since last capture or pawn move
Used for fifty-move rule
Resets to 0 on capture or pawn move
```

### Field 6: Fullmove Number

```
Starts at 1
Incremented after Black's move
```

### Complete Examples

**Starting Position:**

```
rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1
```

**After 1.e4:**

```
rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1
                                                  ^^
                                              En passant
```

**After 1.e4 c5:**

```
rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq c6 0 2
                                                     ^^  ^
                                                 En pass. Fullmove
```

**After 1.e4 c5 2.Nf3:**

```
rnbqkbnr/pp1ppppp/8/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2
                                                     ^    ^
                                                No en p. Halfmove
```

---

## Move Flow & Data Structures

### Client-Side Move Flow

```javascript
// 1. User clicks piece on e2
Board.onSquareClick('e2')
  ↓
uiStore.selectSquare('e2', legalMoves)
  ↓
// getLegalMoves from ChessEngine
engine.getLegalMoves('e2')
  ↓
// chess.js generates legal moves
[
  { to: 'e3', promotion: false, captured: null },
  { to: 'e4', promotion: false, captured: null }
]
  ↓
// UI shows highlights

// 2. User clicks destination e4
Board.onSquareClick('e4')
  ↓
Board.onMoveAttempt('e2', 'e4')
  ↓
// Check if promotion needed
if (!engine.isPromotionMove('e2', 'e4')) {
  executeMove('e2', 'e4')
}
  ↓
// Make move locally (optimistic)
gameStore.makeMove('e2', 'e4')
  ↓
const result = engine.makeMove({ from: 'e2', to: 'e4' })
  ↓
// chess.js validates and executes
{
  color: 'w',
  from: 'e2',
  to: 'e4',
  flags: 'b',
  piece: 'p',
  san: 'e4',
  captured: undefined,
  promotion: undefined
}
  ↓
// Update store state
set({
  fen: engine.fen(),
  board: engine.getBoard(),
  turn: engine.turn(),
  history: engine.history(),
  lastMove: { from: 'e2', to: 'e4' },
  // ... more state
})
  ↓
// Send to server
sendMove({ from: 'e2', to: 'e4' })
```

### Server-Side Validation Flow

```javascript
// Server receives move
socket.on('make-move', ({ from, to, promotion }) => {
  ↓
  // Lookup room
  const room = gameManager.rooms.get(roomId)
  ↓
  // Validate move
  const result = room.makeMove(socketId, { from, to, promotion })
  ↓
  // GameRoom validation
  {
    // 1. Check game is active
    if (room.status !== 'playing') return { success: false }

    // 2. Check player's turn
    const playerColor = room.getPlayerColor(socketId)
    if (playerColor !== room.game.turn()) return { success: false }

    // 3. Validate with chess.js
    const result = room.game.move({ from, to, promotion })
    ↓
    if (!result) return { success: false, error: 'Illegal move' }

    // 4. Check game end
    if (room.game.isCheckmate()) {
      room.status = 'checkmate'
      room.winner = playerColor === 'w' ? 'white' : 'black'
    }

    return {
      success: true,
      data: {
        from, to, promotion,
        san: result.san,
        fen: room.game.fen(),
        turn: room.game.turn(),
        isCheck: room.game.inCheck(),
        isCheckmate: room.game.isCheckmate(),
        // ... more data
      }
    }
  }
  ↓
  // Broadcast to all clients in room
  io.to(roomId).emit('move-made', result.data)
})
```

### Move Object Evolution

```javascript
// 1. User input
{ from: 'e2', to: 'e4' }

// 2. chess.js validation result
{
  color: 'w',
  from: 'e2',
  to: 'e4',
  flags: 'b',
  piece: 'p',
  san: 'e4',
  captured: undefined,
  promotion: undefined
}

// 3. Server enriched data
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

// 4. Client store state
{
  from: 'e2',
  to: 'e4'
}
// (Simplified for UI highlighting)
```

---

## Client-Server Synchronization

### The Optimistic Update Pattern

```javascript
// CLIENT OPTIMISTIC FLOW
User makes move
  ↓
Update local state immediately (optimistic)
  ↓
Send move to server
  ↓
                    ┌─ Server accepts ──→ Keep local state
                    │
Wait for response ──┤
                    │
                    └─ Server rejects ──→ Revert local state

// OPPONENT FLOW
Opponent makes move
  ↓
Server validates
  ↓
Broadcast to all clients
  ↓
Apply move to local state
```

### Synchronization Points

**1. Move Broadcast:**

```javascript
// Received from server
socket.on("move-made", ({ from, to, promotion, fen }) => {
  const localFen = gameStore.fen;

  // If local FEN differs, apply the move
  if (localFen !== fen) {
    gameStore.applyMove(from, to, promotion);
  }
  // If FEN matches, we already applied it optimistically
});
```

**2. Invalid Move:**

```javascript
socket.on("invalid-move", ({ message }) => {
  // Revert optimistic update
  const engine = gameStore.getEngine();
  engine.undo();
  gameStore.loadState(engine.fen());
});
```

**3. Reconnection Sync:**

```javascript
socket.on("sync-state", ({ fen, history, turn, status, winner }) => {
  // Load complete state from server
  gameStore.loadState(fen, history);
  gameStore.setGameStatus(status, winner);
});
```

### Race Condition Handling

**Problem:** Both players move simultaneously

```javascript
// T0: Game state: FEN = "position1", turn = white
// T1: White makes move (client-side, optimistic)
//     Client FEN = "position2", waiting for server
// T2: Black makes move (their client, optimistic)
//     Their FEN = "position2", waiting for server
// T3: Server receives white's move
//     Server FEN = "position2", turn = black
//     Broadcasts move-made to both clients
// T4: Server receives black's move
//     Validates: Is it black's turn? YES
//     Is move legal? YES
//     Server FEN = "position3"
//     Broadcasts move-made to both clients
// T5: Both clients receive both moves in order
//     Final FEN matches server
```

**Solution:** Server is authoritative, processes moves in order

---

## Edge Cases & Error Handling

### Common Edge Cases

#### 1. Promotion Without Piece Selection

```javascript
// User moves pawn to last rank without specifying promotion
makeMove({ from: "e7", to: "e8" });

// chess.js behavior: Auto-promotes to queen
// Our implementation: Show promotion dialog first

if (engine.isPromotionMove(from, to)) {
  showPromotionDialog(from, to);
  // Wait for user selection
  return;
}
```

#### 2. Castling Through Check

```javascript
// User tries to castle while f1 is attacked
makeMove({ from: "e1", to: "g1" });

// chess.js will reject:
// - King would pass through attacked square
return null; // Invalid move
```

#### 3. En Passant Timing

```javascript
// Move 1: e2 → e4 (en passant available at e3)
// Move 2: Other piece moves
// Move 3: Try to capture en passant
makeMove({ from: "d4", to: "e3" });

// chess.js rejects: En passant expired
return null;
```

#### 4. Capturing Your Own Piece

```javascript
// Try to move knight to square occupied by your own pawn
makeMove({ from: "b1", to: "c3" }); // Your pawn is on c3

// chess.js rejects: Can't capture own pieces
return null;
```

#### 5. Moving Pinned Piece

```javascript
// Rook on d1 is pinned by opponent's bishop on a4
// King on e1
// Try to move rook away
makeMove({ from: "d1", to: "d5" });

// chess.js rejects: Would expose king to check
return null;
```

### Error Recovery

```javascript
// 1. Invalid move locally
const result = engine.makeMove({ from, to });
if (!result) {
  showError("Illegal move");
  return;
}

// 2. Server rejects move
socket.on("invalid-move", ({ message }) => {
  engine.undo();
  gameStore.loadState(engine.fen());
  showError(message);
});

// 3. State desync
socket.on("sync-state", (state) => {
  // Trust server state completely
  gameStore.loadState(state.fen, state.history);
});

// 4. Connection lost
socket.on("disconnect", () => {
  // Show reconnecting UI
  // Keep local state for when reconnection succeeds
});
```

### Validation at Multiple Layers

```javascript
// Layer 1: UI Validation
// Only allow clicking your own pieces on your turn
if (piece.color !== playerColor || turn !== playerColor) {
  return; // Don't even select piece
}

// Layer 2: Legal Move Highlighting
// Only show legal moves
const moves = engine.getLegalMoves(selectedSquare);
// User can only click highlighted squares

// Layer 3: Local Engine Validation
const result = engine.makeMove({ from, to });
if (!result) {
  return; // Reject immediately
}

// Layer 4: Server Validation (Authoritative)
const serverResult = room.makeMove(socketId, { from, to });
if (!serverResult.success) {
  // Revert client state
  engine.undo();
}
```

---

## Performance Considerations

### Move Generation Performance

```javascript
// chess.js is highly optimized
// Typical performance:
getLegalMoves('e2')  // ~0.1ms
makeMove({...})      // ~0.5ms
getBoard()           // ~0.1ms
```

### Optimization Techniques

**1. Memoize Legal Moves:**

```javascript
const legalMoveTargets = useMemo(() => {
  const map = new Map();
  legalMoves.forEach((m) => map.set(m.to, m));
  return map;
}, [legalMoves]);

// O(1) lookup instead of O(n) search
```

**2. Lazy Board Updates:**

```javascript
// Only call getBoard() when needed
// Store uses FEN as primary state
// Convert to board array only for rendering
```

**3. Avoid Unnecessary Validation:**

```javascript
// Cache legal moves for selected piece
// Don't recalculate on every render
```

---

## Summary

The chess logic implementation follows these key principles:

1. **Wrapper Pattern** - ChessEngine abstracts chess.js
2. **Server Authority** - Server validates all moves
3. **Optimistic Updates** - Client updates immediately, validates later
4. **FEN as State** - Compact position representation
5. **Comprehensive Rules** - All FIDE rules implemented via chess.js
6. **Multi-Layer Validation** - UI, local, server validation
7. **Error Recovery** - Graceful handling of invalid moves and desyncs

The combination of chess.js (battle-tested rules) with custom wrapper (application-specific API) provides a robust, maintainable chess logic system that powers the entire multiplayer experience.

---

**Created:** February 12, 2026  
**For:** Multiplayer Chess Application  
**Purpose:** Deep technical documentation of chess logic implementation
