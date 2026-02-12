import { useGameSocket } from "./hooks/useGameSocket";
import { useRoomStore } from "./store/roomStore";
import { useGameStore } from "./store/gameStore";
import Lobby from "./components/Lobby";
import GameLayout from "./components/GameLayout";

export default function App() {
  // Initialize socket connection
  useGameSocket();

  const roomId = useRoomStore((s) => s.roomId);
  const opponentConnected = useRoomStore((s) => s.opponentConnected);
  const gameStatus = useGameStore((s) => s.gameStatus);

  // Show game layout when we have a room and game is active
  const showGame =
    roomId &&
    opponentConnected &&
    ["playing", "checkmate", "stalemate", "draw", "resigned"].includes(
      gameStatus,
    );

  return showGame ? <GameLayout /> : <Lobby />;
}
