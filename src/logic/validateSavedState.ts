import type {PuzzleId} from "./puzzles";
import {puzzles} from "./puzzles";
import {numColumns, numRows} from "./constants";
import type {FeatureValue, PuzzleArray} from "./features";
import {features, civilianForbiddenFeatures} from "./features";
import {arraysMatchQ} from "@skedwards88/word_logic";
import {
  convertPuzzleAndCiviliansToPuzzle,
  convertStringToPuzzle,
  convertStringToPuzzleAndCivilians,
} from "./convertPuzzleString";
import type {Validators} from "@skedwards88/shared-components/src/logic/validators";
import {
  isArrayOf,
  isArrayOfArrayOf,
  isNonNegativeInteger,
  isString,
  validateObject,
} from "@skedwards88/shared-components/src/logic/validators";
import type {GameState} from "./gameInit";

export function isPuzzleId(input: unknown): input is PuzzleId {
  return typeof input === "string" && Object.hasOwn(puzzles, input);
}

export function isFeature(input: unknown): input is FeatureValue {
  return (Object.values(features) as readonly unknown[]).includes(input);
}

export function hasPuzzleID(input: unknown): input is {puzzleID: PuzzleId} {
  return (
    typeof input === "object" &&
    input !== null &&
    isPuzzleId((input as {puzzleID?: unknown}).puzzleID)
  );
}

export function hasIsCustom(input: unknown): input is {isCustom: boolean} {
  return (
    typeof input === "object" &&
    input !== null &&
    typeof (input as {isCustom?: unknown}).isCustom === "boolean"
  );
}

function isBoardIndex(input: unknown): input is number {
  return isNonNegativeInteger(input) && input < numColumns * numRows;
}

// Civilians are stored separately in civilianHistory, so should never be in a saved puzzle
function isSavedPuzzleFeature(input: unknown): input is FeatureValue {
  return isFeature(input) && input !== features.civilian;
}

// Not validating these fields so that they can change without losing player progress
export type PersistedState = Omit<
  GameState,
  | "robotStartMood"
  | "robotEndMood"
  | "winText"
  | "startingText"
  | "mouseIsActive"
>;

const gameStateValidators: Validators<PersistedState> = {
  isCustom: (input): input is boolean => typeof input === "boolean",
  fullyInitialized: (input) => input === true,
  station: isString,
  roomName: isString,
  powerCount: isNonNegativeInteger,
  keyCount: isNonNegativeInteger,
  blasterCount: isNonNegativeInteger,
  numberCount: isNonNegativeInteger,
  maxNumber: isNonNegativeInteger,
  path: (input) => isArrayOf(input, isBoardIndex, true),
  validNextIndexes: (input) => isArrayOf(input, isBoardIndex, true),
  civilianHistory: (input) =>
    isArrayOfArrayOf(input, isNonNegativeInteger, true),
  puzzleID: isString,
  puzzle: (input) => isArrayOf(input, isSavedPuzzleFeature, false),
};

function civiliansValidQ(
  civilianHistory: number[][],
  path: number[],
  puzzle: PuzzleArray,
): boolean {
  const startingCivilians = civilianHistory[0];

  if (startingCivilians == null || civilianHistory.length !== path.length) {
    return false;
  }

  return civilianHistory.every((civilians, index) => {
    const currentPath = path.slice(0, index + 1);

    return (
      // civilians added or removed during history
      civilians.length === startingCivilians.length &&
      civilians.every((position) => {
        const feature = puzzle[position];

        return (
          // civilian out of range
          feature != null &&
          // civilian on forbidden feature
          !(civilianForbiddenFeatures as readonly FeatureValue[]).includes(
            feature,
          ) &&
          // civilian on slime
          !currentPath.includes(position)
        );
      })
    );
  });
}

function customValidQ(input: PersistedState): boolean {
  if (isPuzzleId(input.puzzleID)) {
    return false;
  }

  return true;
}

function nonCustomValidQ(input: PersistedState): boolean {
  if (!isPuzzleId(input.puzzleID)) {
    return false;
  }

  const [, expectedStartingCivilians] = convertStringToPuzzleAndCivilians(
    puzzles[input.puzzleID].puzzleStringWithCivilians,
  );

  const startingCivilians = input.civilianHistory[0];

  if (startingCivilians == null) {
    return false;
  }

  const civiliansMatch = arraysMatchQ(
    expectedStartingCivilians,
    startingCivilians,
  );

  // starting civilians not matching expected
  if (!civiliansMatch) {
    return false;
  }

  const expectedPuzzle = convertStringToPuzzle(
    puzzles[input.puzzleID].puzzleStringWithCivilians,
  );
  const actualPuzzle = convertPuzzleAndCiviliansToPuzzle(
    input.puzzle,
    startingCivilians,
  );
  const puzzlesMatch = arraysMatchQ(expectedPuzzle, actualPuzzle);

  // puzzle not matching expected
  if (!puzzlesMatch) {
    return false;
  }

  return true;
}

export function savedStateValidQ(input: unknown): input is PersistedState {
  return (
    validateObject(input, gameStateValidators) &&
    input.puzzle.length === numColumns * numRows &&
    (input.isCustom ? customValidQ(input) : nonCustomValidQ(input)) &&
    civiliansValidQ(input.civilianHistory, input.path, input.puzzle)
  );
}

export function parseSavedState(input: unknown): PersistedState | undefined {
  return savedStateValidQ(input) ? input : undefined;
}
