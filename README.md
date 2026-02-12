# ♟️ Multiplayer Chess Application

A real-time multiplayer chess game built with React, Node.js, and Socket.IO. Play chess with friends online using shareable room codes!

## 🚀 Getting Started

### Prerequisites

Make sure you have the following installed:

- **Node.js** 18.x or higher ([Download](https://nodejs.org/))
- **npm** or **yarn** package manager

### Installation

1. **Clone the repository** (if you haven't already)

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

### Running the Application

You need to run both the backend server and frontend development server.

#### Option 1: Using Two Terminals (Recommended)

**Terminal 1 - Start the Backend Server:**

```bash
cd server
npm start
```

The server will start on `http://localhost:3001`

**Terminal 2 - Start the Frontend:**

```bash
npm run dev
```

The frontend will start on `http://localhost:5173`

#### Option 2: Using a Single Terminal

```bash
# Start backend in background
cd server
npm start &

# Return to root and start frontend
cd ..
npm run dev
```

### Accessing the Application

1. Open your browser and navigate to:

   ```
   http://localhost:5173
   ```

2. **To play a game:**
   - **Player 1:** Click "Create Room" and share the room code
   - **Player 2:** Enter the room code and click "Join Room"
   - Start playing! White moves first

3. **For local testing (same computer):**
   - Open the app in two browser tabs or windows
   - Create a room in one tab, join with the code in another

---

## 📁 Project Structure

```
chessboard/
├── src/                      # Frontend React application
│   ├── components/           # React components
│   ├── store/               # Zustand state management
│   ├── engine/              # Chess logic wrapper
│   ├── hooks/               # Custom React hooks
│   ├── network/             # Socket.IO client
│   └── utils/               # Utility functions
├── server/                   # Backend Node.js server
│   ├── index.js             # Server entry point
│   ├── GameManager.js       # Room management
│   ├── GameRoom.js          # Game logic
│   └── utils.js             # Helper functions
├── documentation/            # Comprehensive docs
└── public/                   # Static assets
```

---
