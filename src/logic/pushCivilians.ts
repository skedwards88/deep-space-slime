import {getNextAdjacentIndex} from "./getNextAdjacentIndex";
import {numColumns, numRows} from "./constants";
import {indexesAdjacentQ} from "./indexesAdjacentQ";
import {getIndexBetween} from "./getIndexBetween";

export function pushCivilians({
  pushedFrom,
  pushedCivilian,
  civilians,
}: {
  pushedFrom: number;
  pushedCivilian: number;
  civilians: number[];
}): number[] {
  if (!civilians.length) {
    return civilians;
  }

  if (!civilians.includes(pushedCivilian)) {
    return civilians;
  }

  const newCivilians = [...civilians];
  let resolvedPushedFrom = pushedFrom;
  let resolvedPushedCivilian = pushedCivilian;

  let pushingComplete = false;
  while (!pushingComplete) {
    // assume that the push uses a blaster if the indexes are not adjacent (ignoring the portal case since civilians can't be on portals)
    const isBlasterPush = !indexesAdjacentQ({
      indexA: resolvedPushedFrom,
      indexB: resolvedPushedCivilian,
      numColumns,
      numRows,
    });

    if (isBlasterPush) {
      const indexBetween = getIndexBetween({
        indexA: resolvedPushedFrom,
        indexB: resolvedPushedCivilian,
        numColumns,
        numRows,
      });

      resolvedPushedFrom = indexBetween;
    }

    const civilianEndIndex = getNextAdjacentIndex({
      index: resolvedPushedFrom,
      adjacentIndex: resolvedPushedCivilian,
      numColumns,
      numRows,
    });

    if (civilianEndIndex === undefined) {
      return newCivilians;
    }

    const civilianPositionToUpdate = civilians.indexOf(resolvedPushedCivilian);
    newCivilians[civilianPositionToUpdate] = civilianEndIndex;

    const civilianDomino = civilians.includes(civilianEndIndex);
    if (civilianDomino) {
      resolvedPushedFrom = pushedCivilian;
      resolvedPushedCivilian = civilianEndIndex;
    } else {
      pushingComplete = true;
    }
  }

  return newCivilians;
}
