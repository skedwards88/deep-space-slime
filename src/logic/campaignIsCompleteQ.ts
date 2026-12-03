import type {PuzzleId} from "./puzzles";
import {puzzles, firstPuzzleId, mapTypes} from "./puzzles";

export function campaignIsCompleteQ(completedLevels: PuzzleId[]): boolean {
  let campaignIsComplete = false;
  let currentPuzzle = firstPuzzleId;

  while (!campaignIsComplete) {
    const currentPuzzleIsComplete = completedLevels.includes(currentPuzzle);

    if (!currentPuzzleIsComplete) {
      break;
    }

    currentPuzzle = puzzles[currentPuzzle].nextPuzzle!; // typecasting because I have a test to ensure that all puzzles have a nextPuzzle value; only the last bonus station lacks one
    campaignIsComplete = puzzles[currentPuzzle].type !== mapTypes.campaign;
  }

  return campaignIsComplete;
}
