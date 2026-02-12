import { useRef, useEffect, useMemo } from "react";
import { useGameStore } from "../store/gameStore";
import clsx from "clsx";

/**
 * MoveHistory — scrollable list of moves in standard algebraic notation,
 * grouped in pairs (white + black per row).
 */
export default function MoveHistory() {
  const history = useGameStore((s) => s.history);
  const scrollRef = useRef(null);

  // Auto-scroll to bottom on new moves
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history.length]);

  // Group moves into pairs: [{ num, white, black }]
  const movePairs = useMemo(() => {
    const pairs = [];
    for (let i = 0; i < history.length; i += 2) {
      pairs.push({
        num: Math.floor(i / 2) + 1,
        white: history[i],
        black: history[i + 1] || null,
      });
    }
    return pairs;
  }, [history]);

  if (movePairs.length === 0) {
    return (
      <div className="text-text-secondary text-sm italic text-center py-4">
        No moves yet
      </div>
    );
  }

  return (
    <div
      ref={scrollRef}
      className="overflow-y-auto max-h-48 lg:max-h-72 scrollbar-thin"
    >
      <table className="w-full text-sm">
        <thead>
          <tr className="text-text-secondary text-xs uppercase tracking-wider">
            <th className="w-8 text-left py-1">#</th>
            <th className="text-left py-1">White</th>
            <th className="text-left py-1">Black</th>
          </tr>
        </thead>
        <tbody>
          {movePairs.map((pair, idx) => (
            <tr
              key={pair.num}
              className={clsx(
                "hover:bg-white/5 transition-colors",
                idx === movePairs.length - 1 && "bg-white/5",
              )}
            >
              <td className="text-text-secondary py-0.5 pr-2">{pair.num}.</td>
              <td
                className={clsx(
                  "py-0.5 font-mono",
                  idx === movePairs.length - 1 &&
                    !pair.black &&
                    "text-cyan font-semibold",
                )}
              >
                {pair.white?.san}
              </td>
              <td
                className={clsx(
                  "py-0.5 font-mono",
                  idx === movePairs.length - 1 &&
                    pair.black &&
                    "text-cyan font-semibold",
                )}
              >
                {pair.black?.san || ""}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
