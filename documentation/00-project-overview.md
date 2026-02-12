# Chess Application - Complete Project Overview

## Table of Contents

1. [Project Summary](#project-summary)
2. [Technology Stack](#technology-stack)
3. [System Architecture](#system-architecture)
4. [Data Flow](#data-flow)
5. [Key Features](#key-features)
6. [Project Structure](#project-structure)
7. [Getting Started](#getting-started)
8. [Design Decisions](#design-decisions)
9. [Future Enhancements](#future-enhancements)

---

## Project Summary

A **real-time multiplayer chess application** built with React and Node.js, featuring:

- **Real-time gameplay** via WebSockets (Socket.IO)
- **Room-based matchmaking** with shareable codes
- **Server-authoritative validation** to prevent cheating
- **Reconnection support** for network interruptions
- **Modern UI** with glassmorphism and neon accents
- **Responsive design** for desktop and mobile

**Play Mode:** Players create or join rooms using 6-character codes, then play against each other in real-time. All chess rules are enforced including castling, en passant, promotion, and draw conditions.

---

## Technology Stack

### Frontend

- **React 18** - UI framework
- **Vite** - Build tool and dev server
- **Zustand** - Lightweight state management
- **Socket.IO Client** - Real-time communication
- **chess.js** - Chess logic validation
- **clsx** - Conditional CSS classes
- **Tailwind CSS** - Utility-first styling

### Backend

- **Node.js** - JavaScript runtime
- **Express** - HTTP server
- **Socket.IO** - WebSocket server
- **chess.js** - Server-side move validation
- **CORS** - Cross-origin resource sharing

### Development Tools

- **ESLint** - Code linting
- **npm** - Package management
- **Git** - Version control

---

## System Architecture

### High-Level Overview

```
┌──────────────────────────────────────────────────────────────┐
│                         Browser                              │
│  ┌────────────────────────────────────────────────────┐     │
│  │              React Application                      │     │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────────┐    │     │
│  │  │  Stores  │  │   Hooks  │  │  Components  │    │     │
│  │  │ (Zustand)│  │          │  │              │    │     │
│  │  └────┬─────┘  └────┬─────┘  └──────┬───────┘    │     │
│  │       │             │                │            │     │
│  │       └──────ChessEngine─────────────┘            │     │
│  │              (chess.js wrapper)                   │     │
│  └───────────────────┬────────────────────────────────┘     │
│                      │ Socket.IO Client                     │
└──────────────────────┼──────────────────────────────────────┘
                       │
                    INTERNET
                       │
┌──────────────────────┼──────────────────────────────────────┐
│                      │ Socket.IO Server                     │
│  ┌───────────────────▼────────────────────────────────┐     │
│  │           Node.js Server (Express)                 │     │
│  │  ┌──────────────┐         ┌──────────────────┐    │     │
│  │  │ GameManager  │◄───────►│   GameRoom       │    │     │
│  │  │              │         │   (chess.js)     │    │     │
│  │  │ - Routing    │         │   - Validation   │    │     │
│  │  │ - Lifecycle  │         │   - Game State   │    │     │
│  │  └──────────────┘         └──────────────────┘    │     │
│  └────────────────────────────────────────────────────┘     │
└──────────────────────────────────────────────────────────────┘
```

### Component Architecture

```
App (Root)
├── useGameSocket (Socket connection + listeners)
├── Lobby (Room creation/joining)
│   ├── Create Room UI
│   ├── Join Room UI
│   └── Waiting Room
│
└── GameLayout (Active game)
    ├── Board
    │   ├── Square (64 instances)
    │   │   └── Piece
    │   ├── DragLayer
    │   └── PromotionDialog
    │
    └── GameInfo
        ├── Turn Indicator
        ├── CapturedPieces
        ├── MoveHistory
        └── Game Actions
```

### State Management Flow

```
                    ┌──────────────┐
                    │  gameStore   │
                    │  - Board     │
                    │  - Moves     │
                    │  - Status    │
                    └──────┬───────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
┌───────▼────────┐  ┌──────▼───────┐  ┌──────▼────────┐
│   roomStore    │  │   uiStore    │  │ ChessEngine   │
│   - Room ID    │  │   - Selected │  │   - chess.js  │
│   - Players    │  │   - Dragging │  │   - Wrapper   │
│   - Connection │  │   - Orient.  │  │               │
└────────────────┘  └──────────────┘  └───────────────┘
```

---

## Data Flow

### Complete Game Flow (Multiplayer)

#### 1. Connection & Room Setup

```
Player 1                          Server                      Player 2
   |                                |                            |
   |─── connect ──────────────────►|                            |
   |◄── connect (success) ─────────|                            |
   |                                |                            |
   |─── create-room ──────────────►|                            |
   |                                |── new GameRoom()           |
   |◄── room-created (W3X7K2) ─────|                            |
   |                                |                            |
   |    [Share code: W3X7K2]        |                            |
   |                                |                            |
   |                                |◄── connect ───────────────|
   |                                |─── connect (success) ─────►|
   |                                |                            |
   |                                |◄── join-room (W3X7K2) ─────|
   |                                |── addPlayer()              |
   |                                |─── room-created ──────────►|
   |◄── player-joined ──────────────┼─── player-joined ─────────►|
   |                                |                            |
```

#### 2. Making a Move

```
Player 1                          Server                      Player 2
   |                                |                            |
   |  User clicks e2, then e4       |                            |
   |  (optimistic local update)     |                            |
   |                                |                            |
   |─── make-move (e2→e4) ─────────►|                            |
   |                                |                            |
   |                          Validate move:                     |
   |                          - Is it P1's turn? ✓               |
   |                          - Is move legal? ✓                 |
   |                          - Execute on server                |
   |                                |                            |
   |◄── move-made (e2→e4) ───────────┼─── move-made (e2→e4) ─────►|
   |                                |                            |
   |  (P1: FEN matches,             |      (P2: FEN differs,     |
   |   no additional update)        |       apply move to board) |
```

#### 3. Invalid Move (Client thinks it's valid, but server rejects)

```
Player 1                          Server                      Player 2
   |                                |                            |
   |  User makes illegal move       |                            |
   |  (optimistic local update)     |                            |
   |                                |                            |
   |─── make-move (invalid) ───────►|                            |
   |                                |                            |
   |                          Validate move:                     |
   |                          - Illegal! ✗                       |
   |                                |                            |
   |◄── invalid-move (error) ───────|                            |
   |                                |          (P2 not notified) |
   |  Undo local move               |                            |
   |  Show error message            |                            |
```

#### 4. Disconnection & Reconnection

```
Player 1                          Server                      Player 2
   |                                |                            |
   |  ✗ Network drops              |                            |
   |                                |                            |
   |                                |◄── opponent-disconnected ───|
   |                    Store P1's state                         |
   |                    Start 5min timer                         |
   |                                |                            |
   |  ✓ Network restored           |                            |
   |                                |                            |
   |─── connect ──────────────────►|                            |
   |─── join-room (W3X7K2) ────────►|                            |
   |                    Recognize P1                             |
   |                    Cancel timer                             |
   |◄── sync-state (full game) ─────|                            |
   |◄── room-created ───────────────|                            |
   |                                |─── opponent-reconnected ───►|
   |                                |                            |
```

#### 5. Game End

```
Player 1                          Server                      Player 2
   |                                |                            |
   |─── make-move (checkmate) ─────►|                            |
   |                                |                            |
   |                          Validate move:                     |
   |                          - Legal move ✓                     |
   |                          - Results in checkmate ✓           |
   |                          - Set winner                       |
   |                                |                            |
   |◄── move-made ───────────────────┼─── move-made ─────────────►|
   |◄── game-over (winner: P1) ──────┼─── game-over ─────────────►|
   |                                |                            |
   |  Show GameOverModal            |      Show GameOverModal    |
```

---

## Key Features

### 1. Real-Time Multiplayer

- **WebSocket-based** for instant move updates
- **Room system** with shareable 6-character codes
- **2-player rooms** (white vs black)
- **Spectator mode** (future enhancement)

### 2. Complete Chess Rules

- All standard piece movements
- Special moves: castling, en passant, promotion
- Check and checkmate detection
- Draw conditions: stalemate, 50-move rule, insufficient material, threefold repetition

### 3. User Experience

- **Drag-and-drop** and **click-to-move** interactions
- **Legal move highlights** with dots and capture indicators
- **Last move highlighting** for easy tracking
- **Check indicator** with pulsing red glow
- **Captured pieces display** with material advantage
- **Move history** in algebraic notation
- **Board flip** for black player perspective

### 4. Resilient Connection

- **Auto-reconnection** on network issues
- **5-minute grace period** for disconnected players
- **State synchronization** on reconnect
- **Opponent notification** of disconnect/reconnect

### 5. Anti-Cheat

- **Server-authoritative validation** - all moves verified server-side
- **Turn enforcement** - can only move on your turn
- **Move legality** - illegal moves rejected
- **FEN synchronization** - both clients must match server state

---

## Project Structure

```
chessboard/
├── documentation/          # THIS FOLDER
│   ├── 00-project-overview.md    (this file)
│   ├── 01-frontend-logic.md
│   ├── 02-ui-logic.md
│   ├── 03-chess-logic.md
│   └── 04-server-logic.md
│
├── public/
│   └── pieces/            # Chess piece SVG images
│
├── src/                   # FRONTEND CODE
│   ├── components/        # React components
│   │   ├── App.jsx
│   │   ├── Lobby.jsx
│   │   ├── GameLayout.jsx
│   │   ├── Board.jsx
│   │   ├── Square.jsx
│   │   ├── Piece.jsx
│   │   ├── DragLayer.jsx
│   │   ├── PromotionDialog.jsx
│   │   ├── GameInfo.jsx
│   │   ├── MoveHistory.jsx
│   │   ├── CapturedPieces.jsx
│   │   └── GameOverModal.jsx
│   │
│   ├── store/             # Zustand stores
│   │   ├── gameStore.js   # Game state
│   │   ├── roomStore.js   # Room/multiplayer state
│   │   └── uiStore.js     # UI interaction state
│   │
│   ├── engine/
│   │   └── ChessEngine.js # chess.js wrapper
│   │
│   ├── hooks/
│   │   ├── useGameSocket.js  # Socket event handlers
│   │   └── useDragPiece.js   # Drag-and-drop logic
│   │
│   ├── network/
│   │   ├── socket.js         # Socket.IO client instance
│   │   └── gameSocket.js     # Socket event emitters
│   │
│   ├── utils/
│   │   └── boardUtils.js     # Board calculations
│   │
│   ├── App.css
│   ├── index.css
│   └── main.jsx           # Entry point
│
├── server/                # BACKEND CODE
│   ├── index.js           # Server initialization
│   ├── GameManager.js     # Room management
│   ├── GameRoom.js        # Game logic
│   ├── utils.js           # Helper functions
│   └── package.json
│
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js 18+ installed
- npm or yarn package manager
- Modern web browser (Chrome, Firefox, Safari, Edge)

### Installation

1. **Clone the repository** (or navigate to project folder)

   ```bash
   cd chessboard
   ```

2. **Install frontend dependencies**

   ```bash
   npm install
   ```

3. **Install backend dependencies**
   ```bash
   cd server
   npm install
   cd ..
   ```

### Running Locally

1. **Start the backend server** (Terminal 1)

   ```bash
   cd server
   npm start
   ```

   Server runs on `http://localhost:3001`

2. **Start the frontend dev server** (Terminal 2)

   ```bash
   npm run dev
   ```

   Frontend runs on `http://localhost:5173`

3. **Open in browser**
   - Navigate to `http://localhost:5173`
   - Open a second tab/window for Player 2

### Playing a Game

1. **Player 1:** Click "Create Room"
2. **Player 1:** Copy the room code (e.g., "W3X7K2")
3. **Player 2:** Enter the room code and click "Join"
4. **Play:** White moves first, then alternating turns
5. **Win:** Checkmate your opponent!

---

## Design Decisions

### 1. Zustand Over Redux

**Why:** Simpler API, less boilerplate, better TypeScript support, smaller bundle size

**Trade-off:** Less established ecosystem than Redux

### 2. Server-Authoritative Validation

**Why:** Prevents cheating, ensures consistency, resolves conflicts

**Trade-off:** Slight latency for move validation (mitigated with optimistic updates)

### 3. Socket.IO Over WebSocket API

**Why:** Auto-reconnection, fallback mechanisms, room support, event-based API

**Trade-off:** Larger client bundle (~20KB)

### 4. chess.js Library

**Why:** Battle-tested, comprehensive rule implementation, active maintenance

**Trade-off:** ~80KB bundle size (acceptable for chess application)

### 5. No Database (Memory-Only)

**Why:** Simplicity, fast development, sufficient for MVP

**Trade-off:** Games lost on server restart, no game history, limits scaling

### 6. Room Code System Over Matchmaking

**Why:** Simpler implementation, play with friends, no ranking system needed

**Trade-off:** No random opponent matching

### 7. React Over Vue/Svelte

**Why:** Large ecosystem, team familiarity, extensive documentation

**Trade-off:** Larger bundle size than Svelte

### 8. Vite Over Create-React-App

**Why:** Faster dev server (HMR), smaller production builds, modern tooling

**Trade-off:** CRA has more established patterns/tutorials

---

## Performance Considerations

### Frontend Optimizations

1. **Zustand Selectors** - Only re-render on needed state changes
2. **useMemo** - Cache expensive calculations (legal moves Map)
3. **useCallback** - Prevent function recreation
4. **React.memo** - Memoize components (Square component)
5. **Optimistic Updates** - Show moves immediately, validate later
6. **CSS Transforms** - Hardware-accelerated animations

### Backend Optimizations

1. **Map Data Structures** - O(1) lookup for rooms and players
2. **Event-Driven** - No polling, events only when needed
3. **Periodic Cleanup** - Remove stale rooms every 5 minutes
4. **Efficient Serialization** - Send only necessary data

### Network Optimizations

1. **Binary Protocol** (potential) - Use MessagePack instead of JSON
2. **Compression** (potential) - gzip WebSocket frames
3. **Minimal Payloads** - Send only changed data

---

## Security Considerations

### Current Implementation

✅ Server-side move validation  
✅ Turn enforcement  
✅ Room access control (private codes)  
✅ No room enumeration (can't list all games)  
✅ Input validation (move format, room codes)

### Potential Improvements

⚠️ Rate limiting (prevent spam)  
⚠️ Authentication (user accounts)
⚠️ HTTPS/WSS in production  
⚠️ CSRF protection  
⚠️ XSS sanitization

---

## Testing Strategy

### Unit Tests (To Implement)

- **ChessEngine:** Move validation, game status detection
- **GameRoom:** Player management, move validation
- **Stores:** State updates, action handlers
- **Utilities:** Room code generation, board calculations

### Integration Tests (To Implement)

- **Socket Flow:** Create → Join → Move → Game End
- **Reconnection:** Disconnect → Reconnect → Sync
- **Error Handling:** Invalid moves, full rooms, bad codes

### E2E Tests (To Implement)

- Full game playthrough with 2 browser instances
- Resignation flow
- Draw scenarios

### Manual Testing Checklist

- [ ] Create room
- [ ] Join room with valid code
- [ ] Join room with invalid code
- [ ] Make legal moves
- [ ] Attempt illegal moves
- [ ] Castling (kingside & queenside)
- [ ] En passant
- [ ] Pawn promotion
- [ ] Check detection
- [ ] Checkmate
- [ ] Stalemate
- [ ] Resignation
- [ ] Disconnect/reconnect
- [ ] Board flip
- [ ] Captured pieces display
- [ ] Move history

---

## Known Issues & Limitations

### Current Limitations

1. **No persistence** - Games lost on server restart
2. **No game history** - Can't view past games
3. **No ELO/ranking** - No skill-based matchmaking
4. **No time controls** - No blitz/rapid/classical modes
5. **No chat** - Can't communicate with opponent
6. **No spectators** - Can't watch ongoing games
7. **Memory-based** - Doesn't scale beyond single server

### Known Bugs

- None reported (new project)

---

## Future Enhancements

### Short-Term (Next Sprint)

1. **Move Sounds** - Audio feedback for moves, captures, check
2. **Time Controls** - Add chess clock (5min blitz, 10min rapid, etc.)
3. **Game History** - Show pgn, download games
4. **Local Game Mode** - Play against friend on same device
5. **Improved Mobile** - Touch-friendly piece dragging
6. **Theme Toggle** - Light/dark mode

### Medium-Term (1-3 months)

1. **User Accounts** - Registration, login, profile
2. **Game Database** - PostgreSQL for game persistence
3. **Match History** - View your past games
4. **ELO Rating** - Skill-based ranking system
5. **Matchmaking** - Find random opponents
6. **Chat System** - In-game messaging
7. **Puzzle Mode** - Daily chess puzzles
8. **Opening Explorer** - Named openings, statistics

### Long-Term (3-6 months)

1. **AI Opponent** - Stockfish integration
2. **Analysis Board** - Evaluate positions, show best moves
3. **Tournaments** - Swiss system, brackets
4. **Spectator Mode** - Watch ongoing games
5. **Variants** - Chess960, Crazyhouse, Bughouse
6. **Mobile Apps** - React Native iOS/Android
7. **Video Chat** - See your opponent while playing
8. **Coaching Tools** - Annotation, lessons

---

## Deployment

### Development

```bash
# Frontend
npm run dev

# Backend
cd server && npm start
```

### Production Build

```bash
# Frontend
npm run build
npm run preview

# Backend
cd server
NODE_ENV=production npm start
```

### Deployment Options

**Frontend (Static Site):**

- Vercel (recommended for Vite)
- Netlify
- AWS S3 + CloudFront
- GitHub Pages
- Cloudflare Pages

**Backend (Node.js):**

- Heroku (WebSocket support)
- Railway
- DigitalOcean App Platform
- AWS ECS (Docker)
- Fly.io

**Recommended:**

- Frontend: Vercel (auto SSL, CDN, instant deploys)
- Backend: Railway (WebSocket support, auto SSL, easy scaling)

---

## Contributing

### Development Workflow

1. Create feature branch: `git checkout -b feature/my-feature`
2. Make changes
3. Test locally
4. Commit: `git commit -m "Add feature X"`
5. Push: `git push origin feature/my-feature`
6. Create pull request

### Code Style

- Use ESLint configuration
- Prettier for formatting
- Conventional commits preferred

### Commit Message Format

```
type(scope): subject

body (optional)

footer (optional)
```

**Types:** feat, fix, docs, style, refactor, test, chore

**Examples:**

```
feat(board): add drag-and-drop support
fix(server): handle disconnection edge case
docs(readme): update installation instructions
```

---

## Resources

### Documentation Files

- **01-frontend-logic.md** - React components, stores, hooks
- **02-ui-logic.md** - Styling, animations, interactions
- **03-chess-logic.md** - ChessEngine wrapper, rules
- **04-server-logic.md** - Socket.IO, GameManager, GameRoom

### External Resources

- [chess.js Documentation](https://github.com/jhlywa/chess.js)
- [Socket.IO Documentation](https://socket.io/docs/v4/)
- [Zustand Documentation](https://github.com/pmndrs/zustand)
- [React Documentation](https://react.dev/)
- [Vite Documentation](https://vitejs.dev/)

### Chess Resources

- [Chess Programming Wiki](https://www.chessprogramming.org/)
- [Lichess Open Source](https://github.com/lichess-org)
- [Chess.com Engineering Blog](https://www.chess.com/news/chess-com-engineering)

---

## License

This project is created for educational purposes.

---

## Contact & Support

For questions or issues, please:

1. Check the documentation files
2. Review the source code comments
3. Create an issue on GitHub (if repository exists)

---

## Acknowledgments

- **chess.js** by jhlywa - Chess logic library
- **Socket.IO** team - Real-time communication
- **Zustand** by pmndrs - State management
- **React** team - UI framework
- **Vite** team - Build tooling

---

**Last Updated:** February 12, 2026  
**Version:** 1.0.0  
**Status:** Active Development
