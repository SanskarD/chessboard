/**
 * Utility: square-to-coordinate and coordinate-to-square conversions
 * for the drag-and-drop system.
 */

/**
 * Convert board pixel coordinates to a chess square name.
 * @param {number} x - Client X coordinate
 * @param {number} y - Client Y coordinate
 * @param {DOMRect} boardRect - Board element's bounding rect
 * @param {'w'|'b'} orientation - Board orientation
 * @returns {string|null} Square name like 'e4' or null if outside board
 */
export function coordsToSquare(x, y, boardRect, orientation) {
  const relX = x - boardRect.left;
  const relY = y - boardRect.top;

  if (
    relX < 0 ||
    relY < 0 ||
    relX > boardRect.width ||
    relY > boardRect.height
  ) {
    return null;
  }

  const squareSize = boardRect.width / 8;
  let col = Math.floor(relX / squareSize);
  let row = Math.floor(relY / squareSize);

  // Clamp
  col = Math.max(0, Math.min(7, col));
  row = Math.max(0, Math.min(7, row));

  if (orientation === "w") {
    // White at bottom: row 0 = rank 8, col 0 = file a
    const file = String.fromCharCode(97 + col);
    const rank = 8 - row;
    return `${file}${rank}`;
  } else {
    // Black at bottom: row 0 = rank 1, col 0 = file h
    const file = String.fromCharCode(97 + (7 - col));
    const rank = row + 1;
    return `${file}${rank}`;
  }
}

/**
 * Get the pixel position of a square's center on the board.
 * @param {string} square - Chess square name like 'e4'
 * @param {DOMRect} boardRect - Board element's bounding rect
 * @param {'w'|'b'} orientation - Board orientation
 * @returns {{ x: number, y: number }}
 */
export function squareToCoords(square, boardRect, orientation) {
  const file = square.charCodeAt(0) - 97; // 0-7
  const rank = parseInt(square[1]) - 1; // 0-7

  const squareSize = boardRect.width / 8;

  let col, row;
  if (orientation === "w") {
    col = file;
    row = 7 - rank;
  } else {
    col = 7 - file;
    row = rank;
  }

  return {
    x: boardRect.left + col * squareSize + squareSize / 2,
    y: boardRect.top + row * squareSize + squareSize / 2,
  };
}

/** Piece value ordering for captured pieces display */
export const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** Maps piece { type, color } to SVG asset path */
export function getPieceImagePath(type, color) {
  const colorChar = color; // 'w' or 'b'
  const pieceChar = type.toUpperCase(); // 'K', 'Q', 'R', 'B', 'N', 'P'
  return `/pieces/${colorChar}${pieceChar}.svg`;
}

/** File labels */
export const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];

/** Rank labels */
export const RANKS = ["1", "2", "3", "4", "5", "6", "7", "8"];
