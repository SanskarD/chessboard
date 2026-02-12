import { io } from "socket.io-client";

/**
 * Socket.IO client singleton.
 * In development, Vite proxies /socket.io to the backend.
 * In production, connect to the same origin.
 */
const URL = import.meta.env.VITE_SERVER_URL || "";

export const socket = io(URL, {
  autoConnect: false,
  reconnection: true,
  reconnectionAttempts: 10,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  timeout: 10000,
});

export default socket;
