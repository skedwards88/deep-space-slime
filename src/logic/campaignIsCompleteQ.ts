import type {PuzzleId} from "./puzzles";
import {puzzles, firstPuzzleId, mapTypes} from "./puzzles";

export function campaignIsCompleteQ(completedLevels: PuzzleId[]): boolean {
  let campaignIsComplete = false;
  let currentPuzzle: PuzzleId | undefined = firstPuzzleId;

  while (!campaignIsComplete && currentPuzzle != null) {
    if (!completedLevels.includes(currentPuzzle)) {
      break;
    }

    currentPuzzle = puzzles[currentPuzzle].nextPuzzle;

    if (currentPuzzle != null) {
      campaignIsComplete = puzzles[currentPuzzle].type !== mapTypes.campaign;
    }
  }

  return campaignIsComplete;
}
