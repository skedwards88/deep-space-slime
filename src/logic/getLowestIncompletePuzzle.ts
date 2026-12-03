import type {PuzzleId} from "./puzzles";
import {puzzles, firstPuzzleId} from "./puzzles";

export function getLowestIncompletePuzzle(
  completedLevels: PuzzleId[],
): PuzzleId | undefined {
  let currentPuzzle: PuzzleId | undefined = firstPuzzleId;

  while (currentPuzzle != null) {
    const currentPuzzleIsComplete = completedLevels.includes(currentPuzzle);

    if (!currentPuzzleIsComplete) {
      return currentPuzzle;
    }

    currentPuzzle = puzzles[currentPuzzle].nextPuzzle;
  }

  // If made it all the way through without finding an incomplete room, return undefined
  return;
}
