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

function optional<T>(
  input: unknown,
  guard: (input: unknown) => input is T,
): input is T | undefined {
  return input === undefined || guard(input);
}

// Not validating these fields so that they can change without losing player progress
type PersistedState = Omit<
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
  station: (input): input is string => typeof input === "string",
  roomName: (input): input is string => typeof input === "string",
  powerCount: isNonNegativeInteger,
  keyCount: isNonNegativeInteger,
  blasterCount: isNonNegativeInteger,
  numberCount: isNonNegativeInteger,
  maxNumber: isNonNegativeInteger,
  customIndex: (input) => optional(input, isNonNegativeInteger),
  path: (input) => isArrayOf(input, isNonNegativeInteger, true),
  validNextIndexes: (input) => isArrayOf(input, isNonNegativeInteger, true),
  civilianHistory: (input) =>
    isArrayOfArrayOf(input, isNonNegativeInteger, true),
  puzzleID: (input) => input === "custom" || isPuzzleId(input),
  puzzle: (input) => isArrayOf(input, isFeature, false),
};

function civiliansValidQ(
  civilianHistory: number[][],
  path: number[],
  puzzle: PuzzleArray,
): boolean {
  if (civilianHistory.length !== path.length) {
    return false;
  }

  // false if civilians added or removed during history
  const startingCivilians = civilianHistory[0];

  if (startingCivilians == null) {
    return false;
  }

  for (const civilians of civilianHistory) {
    if (civilians.length !== startingCivilians.length) {
      return false;
    }
  }

  for (let index = 0; index < civilianHistory.length; index++) {
    const civilians = civilianHistory[index];

    if (civilians == null) {
      return false;
    }

    // civilian out of range
    if (
      civilians.some(
        (civilianPosition) =>
          civilianPosition >= puzzle.length || civilianPosition < 0,
      )
    ) {
      return false;
    }

    // civilian on forbidden feature
    if (
      civilians.some(
        (civilianPosition) =>
          puzzle[civilianPosition] != null && // this should always be true based on the earlier checks but is required by TS
          (civilianForbiddenFeatures as readonly FeatureValue[]).includes(
            puzzle[civilianPosition],
          ),
      )
    ) {
      return false;
    }

    // civilian on slime
    const pathAtPoint = path.slice(0, index + 1);
    if (
      civilians.some((civilianPosition) =>
        pathAtPoint.includes(civilianPosition),
      )
    ) {
      return false;
    }
  }

  return true;
}

function customValidQ(input: PersistedState): boolean {
  if (input.customIndex == null) {
    return false;
  }

  if (input.puzzleID !== "custom") {
    return false;
  }

  const allowedFeatures = Object.keys(features);
  if (
    input.puzzle.filter((feature) => !allowedFeatures.includes(feature)).length
  ) {
    return false;
  }

  return true;
}

function nonCustomValidQ(input: PersistedState): boolean {
  if (input.customIndex != null) {
    return false;
  }

  // The initial validator already narrowed down to PuzzleId or "custom", so don't need to rerun the isPuzzleId check. Just check that not "custom"
  if (input.puzzleID === "custom") {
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
    ((input.isCustom && customValidQ(input)) ||
      (!input.isCustom && nonCustomValidQ(input))) &&
    civiliansValidQ(input.civilianHistory, input.path, input.puzzle)
  );
}
