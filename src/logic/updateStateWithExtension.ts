import {getAdjacentIndexes} from "./getAdjacentIndexes";
import {numColumns, numRows} from "./constants";
import type {PuzzleArray} from "./features";
import {features} from "./features";
import {pushCivilians} from "./pushCivilians";
import type {GameState} from "./gameInit";

type PathState = {
  civilianHistory: number[][];
  powerCount: number;
  keyCount: number;
  blasterCount: number;
  numberCount: number;
  path: number[];
};

// To extend:
// Add the index to the path.
// If the index is a power cell, acquire the power.
// If the index is a key, acquire the key.
// If the index is a door, lose a key.
// If the index is a number, increment the number count.
// If the index is a blaster, acquire the blaster.
// If the index was only accessible with a blaster, lose a blaster.
// Push any civilians
export function updateStateWithExtension({
  index,
  currentGameState,
  puzzle,
}: {
  index: number;
  currentGameState: GameState;
  puzzle: PuzzleArray;
}): GameState;

export function updateStateWithExtension({
  index,
  currentGameState,
  puzzle,
}: {
  index: number;
  currentGameState: PathState;
  puzzle: PuzzleArray;
}): PathState;

export function updateStateWithExtension({
  index,
  currentGameState,
  puzzle,
}: {
  index: number;
  currentGameState: GameState | PathState;
  puzzle: PuzzleArray;
}): GameState | PathState {
  const path = currentGameState.path;
  const lastIndexInPath = path.at(-1);

  // shouldn't get hit but required for TS
  if (lastIndexInPath == null) {
    throw new Error("empty path");
  }

  const currentFeature = puzzle[index];

  // shouldn't get hit but required for TS
  if (currentFeature == null) {
    throw new Error("index out of range");
  }

  const newPath = [...currentGameState.path, index];

  const newCivilians = pushCivilians({
    pushedFrom: lastIndexInPath,
    pushedCivilian: index,
    civilians: currentGameState.civilianHistory.at(-1) ?? [],
  });

  let newKeyCount = currentGameState.keyCount;
  if (currentFeature === features.key) {
    newKeyCount++;
  }
  if (currentFeature === features.door) {
    newKeyCount--;
  }

  let newBlasterCount = currentGameState.blasterCount;
  if (currentFeature === features.blaster) {
    newBlasterCount++;
  }
  // Assume that moving with a blaster if not moving to an adjacent index
  // unless coming from a portal and the number of portals visited is odd
  const adjacentIndexes = getAdjacentIndexes({
    index: lastIndexInPath,
    numColumns,
    numRows,
  });
  if (!adjacentIndexes.includes(index)) {
    let numberPortalsVisited = 0;
    if (currentFeature === features.portal) {
      newPath.forEach((newPathIndex) => {
        const feature = puzzle[newPathIndex];
        if (feature === features.portal) {
          numberPortalsVisited++;
        }
      });
    }
    const isPortalTravel =
      currentFeature === features.portal && numberPortalsVisited % 2 === 0;
    if (!isPortalTravel) {
      newBlasterCount--;
    }
  }

  const parsedNumber = Number.parseInt(currentFeature);
  const spaceIsNumber = Number.isInteger(parsedNumber);
  const newNumberCount = spaceIsNumber
    ? parsedNumber
    : currentGameState.numberCount;

  const newPowerCount =
    currentFeature === features.power
      ? currentGameState.powerCount + 1
      : currentGameState.powerCount;

  return {
    ...currentGameState,
    path: newPath,
    powerCount: newPowerCount,
    blasterCount: newBlasterCount,
    keyCount: newKeyCount,
    numberCount: newNumberCount,
    civilianHistory: [...currentGameState.civilianHistory, newCivilians],
  };
}
