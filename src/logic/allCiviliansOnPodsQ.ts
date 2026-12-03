import type {PuzzleArray} from "./features";
import {features} from "./features";

export function allCiviliansOnPodsQ(
  puzzle: PuzzleArray,
  currentCivilians?: number[],
): boolean {
  if (!currentCivilians) {
    return true;
  }

  return currentCivilians.every(
    (civilian) => puzzle[civilian] === features.pod,
  );
}
