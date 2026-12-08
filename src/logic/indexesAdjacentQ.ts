// Given two indexes in a flat array and the dimensions describing a 2D representation of the array,

import {indexToColumn, indexToRow} from "@skedwards88/word_logic";

// return a boolean indicating whether the indexes are adjacent (top/down/left/right) in the 2D grid
export function indexesAdjacentQ({
  indexA,
  indexB,
  numColumns,
  numRows,
}: {
  indexA?: number | undefined;
  indexB?: number | undefined;
  numColumns: number;
  numRows: number;
}): boolean {
  if (indexA === undefined || indexB === undefined) {
    return false;
  }

  // Error if either index is outside of the grid
  if (indexA >= numColumns * numRows) {
    throw new Error(
      `Input index ${String(indexA)} exceeds the array size ${String(numColumns * numRows)}`,
    );
  }
  if (indexB >= numColumns * numRows) {
    throw new Error(
      `Input index ${String(indexB)} exceeds the array size ${String(numColumns * numRows)}`,
    );
  }

  const columnA = indexToColumn(indexA, numColumns, numRows);
  const rowA = indexToRow(indexA, numColumns, numRows);

  const rowColDiffs: [number, number][] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  for (const [rowDiff, columnDiff] of rowColDiffs) {
    const comparedRow = rowA + rowDiff;
    const comparedCol = columnA + columnDiff;
    // skip the comparison if the row or column would be outside of the grid
    if (
      comparedRow < 0 ||
      comparedCol < 0 ||
      comparedRow >= numRows ||
      comparedCol >= numColumns
    ) {
      continue;
    }
    const comparedIndex = comparedCol + comparedRow * numColumns;
    if (comparedIndex === indexB) {
      return true;
    }
  }
  return false;
}
