// Given an index in a flat array and the dimensions describing a 2D representation of the array,

import {indexToColumn, indexToRow} from "@skedwards88/word_logic";

// return the indexes that are adjacent to the input index (top/down/left/right, no diagonals).
export function getAdjacentIndexes({
  index,
  numColumns,
  numRows,
}: {
  index: number;
  numColumns: number;
  numRows: number;
}): number[] {
  // Error if the index is outside of the grid
  if (index >= numColumns * numRows) {
    throw new Error(
      `Input index ${String(index)} exceeds the array size ${String(numColumns * numRows)}`,
    );
  }
  const column = indexToColumn(index, numColumns, numRows);
  const row = indexToRow(index, numColumns, numRows);

  const rowColDiffs: [number, number][] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  const adjacentIndexes = [];

  for (const [rowDiff, columnDiff] of rowColDiffs) {
    const adjacentRow = row + rowDiff;
    const adjacentColumn = column + columnDiff;
    // skip if the adjacent row or column would be outside of the grid
    if (
      adjacentRow < 0 ||
      adjacentColumn < 0 ||
      adjacentRow >= numRows ||
      adjacentColumn >= numColumns
    ) {
      continue;
    }
    const adjacentIndex = adjacentColumn + adjacentRow * numColumns;
    adjacentIndexes.push(adjacentIndex);
  }

  return adjacentIndexes;
}
