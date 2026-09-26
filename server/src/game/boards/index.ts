import type { Board } from '@runecrawl/shared';
import { placeholderBoard } from './placeholder.js';

const boards: Record<string, Board> = { [placeholderBoard.id]: placeholderBoard };

export function getBoard(id: string): Board {
  const board = boards[id];
  if (!board) throw new Error(`unknown board ${id}`);
  return board;
}
