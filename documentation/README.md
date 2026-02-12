# Chess Application Documentation

Welcome to the complete documentation for the multiplayer chess application!

## 📚 Documentation Files

This folder contains comprehensive end-to-end documentation for the entire project:

### [00-project-overview.md](./00-project-overview.md)

**Start here!** Complete system overview including:

- Project summary and features
- Technology stack
- System architecture diagrams
- Complete data flow examples
- Getting started guide
- Design decisions and rationale
- Future roadmap

### [01-frontend-logic.md](./01-frontend-logic.md)

**Frontend architecture** covering:

- React component structure
- Zustand store architecture (gameStore, roomStore, uiStore)
- Hooks implementation (useGameSocket, useDragPiece)
- Network layer (Socket.IO client)
- Data flow patterns
- Optimistic updates strategy
- Error handling and recovery

### [02-ui-logic.md](./02-ui-logic.md)

**User interface and interactions** including:

- Styling architecture (CSS, Tailwind, design system)
- Board rendering and square grid
- Visual feedback systems (highlights, indicators)
- Drag-and-drop implementation
- Piece rendering (Unicode/SVG)
- Animations and transitions
- Promotion dialog
- Responsive design
- Accessibility considerations

### [03-chess-logic.md](./03-chess-logic.md)

**Chess rules and game logic** explaining:

- ChessEngine wrapper architecture
- Move generation and validation
- Game status detection (check, checkmate, draw)
- Special moves (castling, en passant, promotion)
- FEN notation and board representation
- Move history and PGN export
- Performance characteristics
- Common pitfalls and solutions

### [04-server-logic.md](./04-server-logic.md)

**Backend server architecture** detailing:

- Socket.IO server setup
- GameManager (room lifecycle, event routing)
- GameRoom (game state, move validation)
- Server-authoritative validation
- Reconnection handling
- Event flow diagrams
- Security considerations
- Scaling strategies
- Performance characteristics

---

## 🗺️ Reading Guide

### If you want to understand...

**The entire system:**
→ Start with [00-project-overview.md](./00-project-overview.md)

**How the frontend works:**
→ Read [01-frontend-logic.md](./01-frontend-logic.md), then [02-ui-logic.md](./02-ui-logic.md)

**Chess rules implementation:**
→ Read [03-chess-logic.md](./03-chess-logic.md)

**Server and multiplayer:**
→ Read [04-server-logic.md](./04-server-logic.md)

**How a move flows through the system:**
→ Check "Data Flow" in [00-project-overview.md](./00-project-overview.md)

---

## 🏗️ Architecture Summary

```
┌─────────────────────────────────────────────────────┐
│                    FRONTEND                         │
│                                                     │
│  UI Layer (Components)                              │
│  ↕️                                                  │
│  State Layer (Zustand Stores)                       │
│  ↕️                                                  │
│  Logic Layer (ChessEngine)                          │
│  ↕️                                                  │
│  Network Layer (Socket.IO Client)                   │
└──────────────────┬──────────────────────────────────┘
                   │
                   │ WebSocket
                   │
┌──────────────────┴──────────────────────────────────┐
│                    BACKEND                          │
│                                                     │
│  Connection Layer (Socket.IO Server)                │
│  ↕️                                                  │
│  Routing Layer (GameManager)                        │
│  ↕️                                                  │
│  Game Layer (GameRoom + chess.js)                   │
└─────────────────────────────────────────────────────┘
```

---

## 🎯 Key Concepts

### 1. **Separation of Concerns**

- **Components** handle rendering
- **Stores** manage state
- **Hooks** handle side effects
- **Engine** wraps chess logic
- **Network** handles communication

### 2. **Server-Authoritative Design**

- Client makes optimistic updates
- Server validates all moves
- Server broadcasts validated moves
- Client reverts if rejected

### 3. **Three-Store Architecture**

- **gameStore** - Chess game state
- **roomStore** - Multiplayer/room state
- **uiStore** - UI interaction state

### 4. **Abstraction Layers**

- ChessEngine wraps chess.js
- gameSocket wraps Socket.IO
- Clean APIs hide implementation details

---

## 📊 Project Statistics

**Frontend:**

- ~15 React components
- 3 Zustand stores
- 2 custom hooks
- ~2,500 lines of code

**Backend:**

- 3 main classes
- ~800 lines of code
- 10 socket event handlers

**Total:**

- ~3,300 lines of code
- 5 documentation files
- ~20,000 words of documentation

---

## 🚀 Quick Reference

### Running the Project

```bash
# Backend
cd server && npm start

# Frontend (new terminal)
npm run dev
```

### Key Files

```
Frontend Entry:     src/main.jsx
Root Component:     src/App.jsx
Main Store:         src/store/gameStore.js
Chess Logic:        src/engine/ChessEngine.js
Socket Hook:        src/hooks/useGameSocket.js

Backend Entry:      server/index.js
Room Manager:       server/GameManager.js
Game Logic:         server/GameRoom.js
```

### Important Ports

- Frontend Dev: `http://localhost:5173`
- Backend: `http://localhost:3001`

---

## 🔍 Finding Specific Information

Use your editor's search within these files:

- **"Optimistic"** → Update strategy
- **"Socket.IO"** → Real-time communication
- **"FEN"** → Position notation
- **"Promotion"** → Pawn promotion logic
- **"Reconnection"** → Disconnect handling
- **"Validation"** → Move validation
- **"Zustand"** → State management
- **"GameRoom"** → Server game logic
- **"ChessEngine"** → Chess rules wrapper

---

## 📝 Documentation Standards

Each file follows this structure:

1. **Overview** - Purpose and scope
2. **Core Concepts** - Main ideas and patterns
3. **Detailed Sections** - In-depth explanations
4. **Code Examples** - Practical implementations
5. **Best Practices** - Recommendations
6. **Common Pitfalls** - What to avoid

Code examples use:

- ✅ for recommended patterns
- ❌ for anti-patterns
- Inline comments for clarity

---

## 🤝 Contributing to Documentation

When updating documentation:

1. Keep code examples accurate
2. Update diagrams if architecture changes
3. Add new sections as features are added
4. Use consistent formatting
5. Include practical examples

---

## 📧 Questions?

If the documentation doesn't answer your question:

1. Check the source code (it's well-commented!)
2. Look for similar patterns in the codebase
3. Review related documentation sections
4. Create an issue (if repository exists)

---

**Happy coding! ♟️**

_Last updated: February 12, 2026_
