import {getAdjacentIndexes} from "./getAdjacentIndexes";
import {numColumns, numRows} from "./constants";
import type {PuzzleArray} from "./features";
import {features} from "./features";
import type {GameState} from "./gameInit";

// To backtrack:
// Remove the last index in the path.
// Remove the last civilian history entry
// If the last index was a power cell, remove the power from the power count.
// If the last index was a key, remove the key from the key count.
// If the last index was a door, add a key to the key count.
// If the last index was a number, decrement the number count.
// If the last index was a blaster, remove the blaster from the blaster count.
// If the last index was previously accessed with a blaster, add a blaster to the blaster count.
export function updateStateWithBacktrack({
  index,
  currentGameState,
  puzzle,
}: {
  index: number;
  currentGameState: GameState;
  puzzle: PuzzleArray;
}): GameState {
  const path = currentGameState.path;
  const lastIndexInPath = path.at(-1);

  // shouldn't get hit but required for TS
  if (lastIndexInPath == null) {
    throw new Error("empty path");
  }

  const lastFeatureInPath = puzzle[lastIndexInPath];

  // shouldn't get hit but required for TS
  if (lastFeatureInPath == null) {
    throw new Error("index out of range");
  }

  const newPath = path.slice(0, path.length - 1);
  const newCivilianHistory = currentGameState.civilianHistory.slice(
    0,
    currentGameState.civilianHistory.length - 1,
  );

  let newKeyCount = currentGameState.keyCount;
  if (lastFeatureInPath === features.key) {
    newKeyCount--;
  }
  if (lastFeatureInPath === features.door) {
    newKeyCount++;
  }

  let newBlasterCount = currentGameState.blasterCount;
  if (lastFeatureInPath === features.blaster) {
    newBlasterCount--;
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
    if (puzzle[index] === features.portal) {
      newPath.forEach((newPathIndex) => {
        const feature = puzzle[newPathIndex];
        if (feature === features.portal) {
          numberPortalsVisited++;
        }
      });
    }
    const isPortalTravel =
      puzzle[index] === features.portal && numberPortalsVisited % 2 !== 0;
    if (!isPortalTravel) {
      newBlasterCount++;
    }
  }

  const newNumberCount = Number.isInteger(Number.parseInt(lastFeatureInPath))
    ? currentGameState.numberCount - 1
    : currentGameState.numberCount;

  const newPowerCount =
    lastFeatureInPath === features.power
      ? currentGameState.powerCount - 1
      : currentGameState.powerCount;

  return {
    ...currentGameState,
    path: newPath,
    civilianHistory: newCivilianHistory,
    powerCount: newPowerCount,
    keyCount: newKeyCount,
    numberCount: newNumberCount,
    blasterCount: newBlasterCount,
  };
}
