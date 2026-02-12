import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import { GameManager } from "./GameManager.js";

const PORT = process.env.PORT || 3001;

const app = express();
app.use(cors());

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", uptime: process.uptime() });
});

const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: ["http://localhost:5173", "http://localhost:4173"],
    methods: ["GET", "POST"],
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

// Initialize game manager
const gameManager = new GameManager(io);

// Handle connections
io.on("connection", (socket) => {
  gameManager.handleConnection(socket);
});

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("SIGTERM received — shutting down...");
  gameManager.destroy();
  io.close();
  httpServer.close(() => process.exit(0));
});

process.on("SIGINT", () => {
  console.log("SIGINT received — shutting down...");
  gameManager.destroy();
  io.close();
  httpServer.close(() => process.exit(0));
});

httpServer.listen(PORT, () => {
  console.log(`♟  Chess server running on http://localhost:${PORT}`);
});
