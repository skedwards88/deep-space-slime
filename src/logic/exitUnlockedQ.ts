import {allCiviliansOnPodsQ} from "./allCiviliansOnPodsQ";
import type {PuzzleArray} from "./features";
import {getMaxPowerCount} from "./getMaxPowerCount";

export function exitUnlockedQ({
  numberCount,
  maxNumber,
  currentCivilians,
  puzzle,
  powerCount,
}: {
  numberCount: number;
  maxNumber: number;
  currentCivilians: number[];
  puzzle: PuzzleArray;
  powerCount: number;
}): boolean {
  return (
    numberCount === maxNumber &&
    allCiviliansOnPodsQ(puzzle, currentCivilians) &&
    getMaxPowerCount(puzzle) === powerCount
  );
}
