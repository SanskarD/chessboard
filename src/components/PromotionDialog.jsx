import { getPieceImagePath } from "../utils/boardUtils";
import clsx from "clsx";

const PROMOTION_PIECES = ["q", "r", "b", "n"];
const PIECE_NAMES = { q: "Queen", r: "Rook", b: "Bishop", n: "Knight" };

/**
 * PromotionDialog — modal overlay for pawn promotion piece selection.
 */
export default function PromotionDialog({ color, onSelect, onCancel }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
      onClick={onCancel}
      style={{ animation: "fade-in 0.15s ease-out" }}
    >
      <div
        className="glass-card rounded-2xl p-6 flex flex-col items-center gap-4"
        onClick={(e) => e.stopPropagation()}
        style={{ animation: "slide-up 0.2s ease-out" }}
      >
        <h3 className="text-lg font-bold bg-gradient-to-r from-accent to-cyan bg-clip-text text-transparent">Promote Pawn</h3>
        <div className="flex gap-3">
          {PROMOTION_PIECES.map((piece) => (
            <button
              key={piece}
              onClick={() => onSelect(piece)}
              className={clsx(
                "w-16 h-16 md:w-20 md:h-20 rounded-xl flex items-center justify-center",
                "bg-white/5 hover:bg-accent/15 transition-all duration-200",
                "hover:scale-110 active:scale-95",
                "border border-white/10 hover:border-accent/40 hover:shadow-[0_0_16px_rgba(139,92,246,0.25)]",
              )}
              title={PIECE_NAMES[piece]}
            >
              <img
                src={getPieceImagePath(piece, color)}
                alt={PIECE_NAMES[piece]}
                className="w-12 h-12 md:w-16 md:h-16"
                draggable={false}
              />
            </button>
          ))}
        </div>
        <p className="text-text-secondary text-sm">
          Choose a piece for promotion
        </p>
      </div>
    </div>
  );
}
