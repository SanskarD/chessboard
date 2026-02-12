# UI Logic Documentation

## Overview

The UI layer handles all visual rendering, user interactions, animations, and responsive design for the chess application. Built with React and custom CSS with glassmorphism effects.

---

## Styling Architecture

### CSS Structure

**Files:**

- `src/index.css` - Global styles, CSS variables, utility classes
- `src/App.css` - Component-specific styles
- Inline Tailwind classes via `clsx` utility

### Design System

**Color Palette:**

```css
:root {
  --bg-primary: #0a0a0f; /* Deep space background */
  --bg-secondary: #13131a; /* Card backgrounds */
  --accent: #8b5cf6; /* Purple accent */
  --accent-light: #a78bfa; /* Light purple */
  --cyan: #22d3ee; /* Cyan highlights */
  --neon-pink: #ec4899; /* Pink alerts */
  --text-primary: #e5e7eb; /* White text */
  --text-secondary: #9ca3af; /* Gray text */
}
```

**Theme: "Cyberpunk Chess"**

- Dark space background with star field
- Glassmorphism cards (backdrop-blur, transparency)
- Neon glow effects on interactive elements
- Smooth transitions and animations
- Gradient text effects

---

## Board Rendering

### Square Grid System

**Implementation:** CSS Grid (8×8)

```css
.board {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  grid-template-rows: repeat(8, 1fr);
  width: min(90vmin, 640px);
  aspect-ratio: 1;
}
```

**Board Orientations:**

- **White orientation (default):** Rank 1 at bottom, a-file on left
- **Black orientation:** Rank 8 at bottom, h-file on left

**Coordinate Labeling:**

- Files (a-h): Along bottom/top edge
- Ranks (1-8): Along left/right edge
- Labels positioned absolutely outside board grid
- Flip with board orientation

### Square Color Logic

```javascript
const isLight = (rank + file) % 2 === 0;
const squareColor = isLight ? "#e8e4d9" : "#b58863";
```

**Considerations:**

- Rank/file indices from board array
- Consistent coloring regardless of orientation
- Hover effects only on legal moves

---

## Visual Feedback Systems

### 1. Piece Selection

**Effect:** Highlighted square with accent glow

```css
.square--selected {
  background: rgba(139, 92, 246, 0.3);
  box-shadow: inset 0 0 20px rgba(139, 92, 246, 0.6);
}
```

**Trigger:** Click on own piece when it's your turn

---

### 2. Legal Move Indicators

**Empty Square:** Semi-transparent dot

```css
.legal-move-empty::after {
  content: "";
  width: 30%;
  height: 30%;
  background: rgba(139, 92, 246, 0.5);
  border-radius: 50%;
}
```

**Capture Move:** Ring around the piece

```css
.legal-move-capture::after {
  content: "";
  width: 100%;
  height: 100%;
  border: 4px solid rgba(236, 72, 153, 0.6);
  border-radius: 8px;
}
```

**Calculation:**

```javascript
const legalMoveTargets = useMemo(() => {
  const map = new Map();
  legalMoves.forEach((m) => {
    map.set(m.to, {
      isCapture: m.captured !== null,
    });
  });
  return map;
}, [legalMoves]);
```

---

### 3. Last Move Highlight

**Effect:** Subtle yellow glow on both source and destination squares

```css
.square--last-move {
  background: rgba(255, 255, 102, 0.25);
  box-shadow: inset 0 0 10px rgba(255, 255, 102, 0.4);
}
```

**Purpose:** Help players track move sequence

---

### 4. Check Indicator

**Effect:** Pulsing red glow on king's square

```css
.square--check {
  animation: pulse-check 1.5s ease-in-out infinite;
  background: rgba(239, 68, 68, 0.3);
}

@keyframes pulse-check {
  0%,
  100% {
    box-shadow: 0 0 20px rgba(239, 68, 68, 0.8);
  }
  50% {
    box-shadow: 0 0 40px rgba(239, 68, 68, 1);
  }
}
```

**Logic:**

```javascript
const isKingInCheck = inCheck && square === kingSquare;
```

---

## Drag and Drop System

### Implementation Strategy

**Approach:** Custom drag implementation (not HTML5 drag API) for better control

### Mouse Event Flow

1. **Mouse Down** (`onMouseDown` on Square)

   ```javascript
   const handleMouseDown = (e) => {
     if (!piece || !canMove) return;
     setDragging(
       true,
       {
         square: piece.square,
         type: piece.type,
         color: piece.color,
       },
       { x: e.clientX, y: e.clientY },
     );
   };
   ```

2. **Mouse Move** (Global listener on Board)

   ```javascript
   const handleMouseMove = (e) => {
     if (!isDragging) return;
     updateDragPosition({ x: e.clientX, y: e.clientY });
   };
   ```

3. **Mouse Up** (Global listener on Board)
   ```javascript
   const handleMouseUp = (e) => {
     if (!isDragging) return;
     const dropSquare = getSquareFromCoordinates(e.clientX, e.clientY);
     if (dropSquare && isLegalMove(dropSquare)) {
       onMoveAttempt(dragPiece.square, dropSquare);
     }
     clearDrag();
   };
   ```

### Coordinate Conversion

```javascript
const getSquareFromCoordinates = (clientX, clientY) => {
  const rect = boardRef.current.getBoundingClientRect();
  const boardSize = rect.width;
  const squareSize = boardSize / 8;

  // Relative position
  const x = clientX - rect.left;
  const y = clientY - rect.top;

  // Grid position
  let file = Math.floor(x / squareSize);
  let rank = 7 - Math.floor(y / squareSize);

  // Adjust for board orientation
  if (boardOrientation === "b") {
    file = 7 - file;
    rank = 7 - rank;
  }

  // Convert to square notation
  return FILES[file] + RANKS[rank]; // e.g., "e4"
};
```

### DragLayer Component

**Purpose:** Render dragged piece following cursor (outside board DOM)

**Position Calculation:**

```javascript
const style = {
  position: "fixed",
  left: dragPosition.x,
  top: dragPosition.y,
  transform: "translate(-50%, -50%)",
  pointerEvents: "none",
  zIndex: 1000,
  opacity: 0.9,
};
```

**Optimization:** Use CSS `transform` instead of `left`/`top` for better performance

---

## Piece Rendering

### Unicode Chess Symbols

**Mapping:**

```javascript
const PIECE_UNICODE = {
  wk: "♔",
  wq: "♕",
  wr: "♖",
  wb: "♗",
  wn: "♘",
  wp: "♙",
  bk: "♚",
  bq: "♛",
  br: "♜",
  bb: "♝",
  bn: "♞",
  bp: "♟",
};
```

**Styling:**

```css
.piece {
  font-size: clamp(2rem, 8vmin, 4rem);
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
  cursor: grab;
  user-select: none;
}

.piece--white {
  color: #f8f8f8;
  filter: drop-shadow(0 0 4px rgba(255, 255, 255, 0.5));
}

.piece--black {
  color: #1a1a1a;
  filter: drop-shadow(0 0 4px rgba(0, 0, 0, 0.8));
}
```

### Alternative: SVG Images

**Location:** `/public/pieces/`

```
wK.svg, wQ.svg, wR.svg, wB.svg, wN.svg, wP.svg
bK.svg, bQ.svg, bR.svg, bB.svg, bN.svg, bP.svg
```

**Rendering:**

```jsx
<img
  src={`/pieces/${piece.color}${piece.type.toUpperCase()}.svg`}
  alt={piece.type}
  className="piece-image"
/>
```

---

## Promotion Dialog

### Visual Design

**Layout:** Modal overlay with centered piece selection

```
┌─────────────────────┐
│                     │
│   Choose Piece:     │
│   [♕] [♖] [♗] [♘]  │
│                     │
└─────────────────────┘
```

**Styling:**

```css
.promotion-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
}

.promotion-choices {
  display: flex;
  gap: 1rem;
  background: var(--bg-secondary);
  padding: 2rem;
  border-radius: 1rem;
  border: 2px solid var(--accent);
  box-shadow: 0 0 60px rgba(139, 92, 246, 0.4);
}

.promotion-piece {
  font-size: 4rem;
  padding: 1rem;
  cursor: pointer;
  transition:
    transform 0.2s,
    filter 0.2s;
}

.promotion-piece:hover {
  transform: scale(1.15);
  filter: drop-shadow(0 0 16px var(--accent));
}
```

**Interaction:**

- Click piece → Execute move with promotion
- Click outside → Cancel (optional behavior)
- Keyboard: Q/R/B/N keys

---

## Animations

### Board Entry

```css
@keyframes slide-up {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.board {
  animation: slide-up 0.4s ease-out;
}
```

### Piece Move Transition

```css
.piece {
  transition: transform 0.15s ease-out;
}
```

### Glow Pulse (Check, Accents)

```css
@keyframes pulse-glow {
  0%,
  100% {
    box-shadow: 0 0 20px var(--accent);
  }
  50% {
    box-shadow: 0 0 40px var(--accent);
  }
}
```

### Loading Spinner

```css
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.spinner {
  border: 3px solid transparent;
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}
```

### Room Code Float

```css
@keyframes float {
  0%,
  100% {
    transform: translateY(0px);
  }
  50% {
    transform: translateY(-10px);
  }
}
```

---

## Responsive Design

### Breakpoints

**Desktop (1024px+):**

- Board on left, info panel on right (side-by-side)
- Board size: up to 640px
- Info panel: 320px width

**Tablet (768px - 1023px):**

- Board on top, info panel below (stacked)
- Board size: 70vmin
- Full-width info panel

**Mobile (< 768px):**

- Single column layout
- Board size: 90vmin
- Simplified info panel (tabs?)
- Hide move history, show only turn/captured

### Layout Utilities

```jsx
<div className="flex flex-col lg:flex-row gap-6">
  <Board />
  <GameInfo />
</div>
```

### Font Scaling

```css
.board {
  font-size: clamp(1rem, 2.5vmin, 2rem);
}
```

---

## Game Info Panel

### Section Layout

```
┌────────────────────┐
│  🔄 White's Turn   │ ← Turn indicator
├────────────────────┤
│  Captured Pieces   │
│  ♟♟♟ ♞♝           │ ← Visual display
├────────────────────┤
│  Move History      │
│  1. e4 e5          │
│  2. Nf3 Nc6        │ ← Scrollable list
│  3. Bb5            │
├────────────────────┤
│  [Resign] [Flip]   │ ← Actions
└────────────────────┘
```

### Captured Pieces Display

**Logic:**

```javascript
const renderCapturedPieces = (pieces) => {
  const grouped = pieces.reduce((acc, type) => {
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {});

  return Object.entries(grouped).map(([type, count]) => (
    <span key={type}>
      {PIECE_UNICODE[`w${type}`]}
      {count > 1 && <sup>×{count}</sup>}
    </span>
  ));
};
```

**Material Advantage:**

```javascript
const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9 };

const calculateAdvantage = (whiteCaptured, blackCaptured) => {
  const whiteValue = blackCaptured.reduce((sum, p) => sum + PIECE_VALUES[p], 0);
  const blackValue = whiteCaptured.reduce((sum, p) => sum + PIECE_VALUES[p], 0);
  return whiteValue - blackValue; // Positive = white ahead
};
```

### Move History Formatting

**Format:**

```
1. e4 e5
2. Nf3 Nc6
3. Bb5 a6
```

**Implementation:**

```javascript
const formatHistory = (moves) => {
  const formatted = [];
  for (let i = 0; i < moves.length; i += 2) {
    const moveNum = Math.floor(i / 2) + 1;
    const white = moves[i]?.san || "";
    const black = moves[i + 1]?.san || "";
    formatted.push(`${moveNum}. ${white} ${black}`);
  }
  return formatted;
};
```

**Auto-scroll:**

```javascript
const historyRef = useRef(null);

useEffect(() => {
  if (historyRef.current) {
    historyRef.current.scrollTop = historyRef.current.scrollHeight;
  }
}, [history]);
```

---

## Game Over Modal

### Modal Structure

```jsx
<div className="modal-overlay">
  <div className="modal-content glass-card">
    <div className="modal-icon">{getResultIcon(result)}</div>
    <h2>{getResultTitle(result)}</h2>
    <p className="winner">{winner && `${winner} wins!`}</p>
    <div className="modal-stats">
      <div>Moves: {history.length}</div>
      <div>Duration: {formatDuration(duration)}</div>
    </div>
    <div className="modal-actions">
      <button onClick={handleNewGame}>New Game</button>
      <button onClick={handleBackToLobby}>Lobby</button>
    </div>
  </div>
</div>
```

### Result Messages

```javascript
const RESULT_CONFIG = {
  checkmate: {
    icon: "👑",
    title: "Checkmate!",
    color: "var(--neon-pink)",
  },
  stalemate: {
    icon: "🤝",
    title: "Stalemate",
    color: "var(--cyan)",
  },
  draw: {
    icon: "⚖️",
    title: "Draw",
    color: "var(--text-secondary)",
  },
  resigned: {
    icon: "🏳️",
    title: "Resignation",
    color: "var(--accent)",
  },
};
```

---

## Accessibility Considerations

### Keyboard Navigation

**Implemented:**

- Escape → Cancel drag/deselect
- Arrow keys → Navigate board (future)
- Enter → Confirm move (future)

### Screen Reader Support

**ARIA Labels:**

```jsx
<div
  role="button"
  aria-label={`${piece.color} ${piece.type} on ${square}`}
  tabIndex={0}
>
```

**Move Announcements:**

```javascript
// Live region for move announcements
<div role="status" aria-live="polite" className="sr-only">
  {lastMove && `${lastMove.san} was played`}
</div>
```

### Focus Management

- Focus promotion dialog on open
- Trap focus within modal
- Return focus to board after move

---

## Performance Optimizations

### 1. Virtualization (Future)

For move history list if it gets very long (100+ moves)

### 2. CSS Containment

```css
.square {
  contain: layout style paint;
}
```

### 3. will-change Hint

```css
.piece {
  will-change: transform;
}
```

### 4. Memoization

```jsx
const Square = memo(({ square, piece, isSelected, ... }) => {
  // Only re-render if props change
}, (prev, next) => {
  return prev.piece === next.piece
      && prev.isSelected === next.isSelected
      && prev.isLegalMove === next.isLegalMove
})
```

### 5. Debounced Resize

```javascript
const handleResize = debounce(() => {
  // Recalculate board dimensions
}, 150);
```

---

## Theme Customization (Future)

**Potential Themes:**

1. **Classic** - Traditional brown board
2. **Neon** - Current cyberpunk style
3. **Ocean** - Blue/teal palette
4. **Forest** - Green/brown natural
5. **High Contrast** - Accessibility mode

**Implementation:**
CSS custom properties + theme toggle

```javascript
document.documentElement.setAttribute("data-theme", "classic");
```

---

## Browser Compatibility

**Tested On:**

- Chrome 120+
- Firefox 120+
- Safari 17+
- Edge 120+

**Fallbacks:**

- `backdrop-filter` → Simple background
- CSS Grid → Flexbox fallback
- `clamp()` → Media query-based sizing

**Polyfills:**

- None required for modern browsers
- Consider for older browsers if needed
