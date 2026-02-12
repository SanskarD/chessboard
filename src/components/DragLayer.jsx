import { useUiStore } from "../store/uiStore";
import { getPieceImagePath } from "../utils/boardUtils";

/**
 * DragLayer — renders a floating piece image that follows the cursor
 * during a drag operation. Positioned with CSS fixed positioning.
 */
export default function DragLayer() {
  const isDragging = useUiStore((s) => s.isDragging);
  const dragPiece = useUiStore((s) => s.dragPiece);
  const dragPosition = useUiStore((s) => s.dragPosition);

  if (!isDragging || !dragPiece || !dragPosition) return null;

  const imagePath = getPieceImagePath(dragPiece.type, dragPiece.color);

  return (
    <div
      className="fixed pointer-events-none z-[1000]"
      style={{
        left: dragPosition.x,
        top: dragPosition.y,
        transform: "translate(-50%, -50%)",
      }}
    >
      <img
        src={imagePath}
        alt="Dragging piece"
        className="w-16 h-16 md:w-20 md:h-20 drop-shadow-xl"
        draggable={false}
      />
    </div>
  );
}
