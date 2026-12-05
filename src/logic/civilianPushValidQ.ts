import {numColumns, numRows} from "./constants";
import type {FeatureValue, PuzzleArray} from "./features";
import {civilianForbiddenFeatures} from "./features";
import {getNextAdjacentIndex} from "./getNextAdjacentIndex";

export function civilianPushValidQ({
  pushedCivilian,
  pushedFrom,
  currentCivilians,
  puzzle,
  path,
}: {
  pushedCivilian: number;
  pushedFrom: number;
  currentCivilians: number[];
  puzzle: PuzzleArray;
  path: number[];
}): boolean {
  const civilianEndIndex = getNextAdjacentIndex({
    index: pushedFrom,
    adjacentIndex: pushedCivilian,
    numColumns,
    numRows,
  });

  // if the civilian would be pushed to a new row (undefined adjacent index), return false
  if (civilianEndIndex === undefined) {
    return false;
  }

  // if the civilian would be pushed onto slime (index in path), return false
  if (path.includes(civilianEndIndex)) {
    return false;
  }

  // If the civilian would be pushed onto another civilian, then check the result of that push instead
  const civilianDomino = currentCivilians.includes(civilianEndIndex);
  if (civilianDomino) {
    return civilianPushValidQ({
      pushedCivilian: civilianEndIndex,
      pushedFrom: pushedCivilian,
      currentCivilians,
      puzzle,
      path,
    });
  }

  const civilianEndFeature = puzzle[civilianEndIndex];

  // Shouldn't get hit but required for TS
  if (civilianEndFeature == null) {
    throw new Error("civilianEndIndex out of range");
  }

  return !(civilianForbiddenFeatures as readonly FeatureValue[]).includes(
    civilianEndFeature,
  );
}
