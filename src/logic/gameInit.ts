import type {ReactNode} from "react";
import {getValidNextIndexes} from "./getValidNextIndexes";
import type {PuzzleId, RobotMood} from "./puzzles";
import {puzzles, firstPuzzleId} from "./puzzles";
import {hasIsCustom, hasPuzzleID, parseSavedState} from "./validateSavedState";
import {validateCustomPuzzle} from "./validateCustomPuzzle";
import {
  convertStringToPuzzleAndCivilians,
  convertPuzzleAndCiviliansToPuzzle,
} from "./convertPuzzleString";
import {
  numColumns,
  numRows,
  customStationName,
  customWinText,
  customStartingText,
  customRobotMood,
} from "./constants";
import type {PuzzleArray} from "./features";
import {features} from "./features";
import {getFromStorage} from "@skedwards88/shared-components/src/logic/safeStorage";
import {parseFromGuard} from "@skedwards88/shared-components/src/logic/validators";

type PreInitGameState = {
  fullyInitialized: false;
  isCustom: boolean;
  customIndex?: number | undefined;
  puzzleID: PuzzleId | "custom";
  station: string;
  roomName: string;
  startingText: ReactNode;
  winText: ReactNode;
  robotStartMood: RobotMood;
  robotEndMood: RobotMood;
  puzzle: PuzzleArray;
  civilianHistory: number[][];
};

export type GameState = Omit<PreInitGameState, "fullyInitialized"> & {
  fullyInitialized: true;
  powerCount: number;
  keyCount: number;
  blasterCount: number;
  numberCount: number;
  maxNumber: number;
  validNextIndexes: number[];
  path: number[];
  mouseIsActive: boolean;
};

function customInit({
  useSaved,
  customSeed,
  customIndex,
}: {
  useSaved: boolean;
  customSeed: string;
  customIndex?: number | undefined;
}): PreInitGameState | GameState {
  // Return the saved state if we can
  let savedState = useSaved
    ? getFromStorage("deepSpaceSlimeSavedState", parseSavedState)
    : undefined;

  if (savedState != null) {
    return {
      ...savedState,
      mouseIsActive: false,
      // Overwrite these properties in case we changed them mid-play.
      // They don't affect the puzzle, so we don't need to reset the player's progress.
      station: customStationName,
      startingText: customStartingText,
      winText: customWinText,
      robotStartMood: customRobotMood,
      robotEndMood: customRobotMood,
    };
  }

  // Convert the query string into a puzzle
  let customName;
  let customEncodedPuzzle;
  let puzzle;
  let startingCivilians;
  let resolvedCustomSeed = customSeed;
  try {
    if (!resolvedCustomSeed.startsWith("custom-")) {
      throw new Error("Custom seed did not start with 'custom-'");
    }

    resolvedCustomSeed = resolvedCustomSeed.substring("custom-".length);

    [customName, customEncodedPuzzle] = resolvedCustomSeed.split("_");

    if (customName == null || customEncodedPuzzle == null) {
      throw new Error("couldn't resolve custom name or encoding");
    }

    customName = customName.replaceAll("+", " ");
    [puzzle, startingCivilians] =
      convertStringToPuzzleAndCivilians(customEncodedPuzzle);
    const puzzleWithCivilians = convertPuzzleAndCiviliansToPuzzle(
      puzzle,
      startingCivilians,
    );

    // Make sure that the puzzle passes all of the validation (in case someone edits/mangles the query string)
    const {isValid} = validateCustomPuzzle({
      puzzleWithCivilians,
    });
    if (!isValid) {
      throw new Error("Custom puzzle is not valid.");
    }
  } catch (error) {
    console.error(
      `Error generating custom puzzle from query: ${String(error)}`,
    );
    // If couldn't generate a puzzle, use the non-custom init instead
    if (!useSaved) {
      savedState = getFromStorage("deepSpaceSlimeSavedState", parseSavedState);
    }
    // The !== "custom" check is redundant with the puzzleID in puzzles check but is required due to TS limitations
    let puzzleID: PuzzleId = firstPuzzleId;
    if (
      savedState?.puzzleID &&
      savedState.puzzleID !== "custom" &&
      savedState.puzzleID in puzzles
    ) {
      puzzleID = savedState.puzzleID;
    }
    return nonCustomInit({useSaved, puzzleID});
  }

  return {
    fullyInitialized: false,
    isCustom: true,
    customIndex,
    puzzleID: "custom",
    station: customStationName,
    roomName: customName,
    startingText: customStartingText,
    winText: customWinText,
    robotStartMood: customRobotMood,
    robotEndMood: customRobotMood,
    puzzle,
    civilianHistory: [startingCivilians],
  };
}

function nonCustomInit({
  useSaved,
  puzzleID,
}: {
  useSaved: boolean;
  puzzleID?: PuzzleId | undefined;
}): PreInitGameState | GameState {
  let resolvedPuzzleID = puzzleID;

  if (resolvedPuzzleID == null || !(resolvedPuzzleID in puzzles)) {
    resolvedPuzzleID = firstPuzzleId;
  }

  let puzzleData = puzzles[resolvedPuzzleID];

  // Return the saved state if we can
  const savedState = useSaved
    ? getFromStorage("deepSpaceSlimeSavedState", parseSavedState)
    : undefined;

  if (savedState != null && savedState.puzzleID !== "custom") {
    return {
      ...savedState,
      mouseIsActive: false,
      // Overwrite these properties in case we changed them mid-play.
      // They don't affect the puzzle, so we don't need to reset the player's progress.
      station: puzzles[savedState.puzzleID].station,
      roomName: puzzles[savedState.puzzleID].roomName,
      startingText: puzzles[savedState.puzzleID].startingText,
      winText: puzzles[savedState.puzzleID].winText,
      robotStartMood: puzzles[savedState.puzzleID].robotStartMood,
      robotEndMood: puzzles[savedState.puzzleID].robotEndMood,
    };
  }

  // If the saved state wasn't valid but we were instructed to use the saved state,
  // use the puzzleID from the saved state if possible
  if (useSaved) {
    // only validating the puzzleID field since that's all that I'm using here
    const savedId = getFromStorage("deepSpaceSlimeSavedState", (input) =>
      parseFromGuard(input, hasPuzzleID),
    )?.puzzleID;

    if (savedId != null) {
      try {
        puzzleData = puzzles[savedId];
        resolvedPuzzleID = savedId;
      } catch (error) {
        console.warn(error);
      }
    }
  }

  const [puzzle, startingCivilians] = convertStringToPuzzleAndCivilians(
    puzzleData.puzzleStringWithCivilians,
  );
  return {
    fullyInitialized: false,
    isCustom: false,
    puzzleID: resolvedPuzzleID,
    station: puzzleData.station,
    roomName: puzzleData.roomName,
    startingText: puzzleData.startingText,
    winText: puzzleData.winText,
    robotStartMood: puzzleData.robotStartMood,
    robotEndMood: puzzleData.robotEndMood,
    puzzle,
    civilianHistory: [startingCivilians],
  };
}

export function gameInit({
  useSaved = true,
  puzzleID,
  isCustom = false,
  customSeed,
  customIndex,
}:
  // If isCustom is false/unspecified and useSaved is false, optionally need puzzleID
  | {
      isCustom?: false;
      useSaved: false;
      puzzleID?: PuzzleId;
      customSeed?: string | null;
      customIndex?: number;
    }
  // If isCustom is true, need customSeed and optionally customIndex
  | {
      isCustom: true;
      customSeed: string;
      customIndex?: number;
      useSaved?: boolean;
      puzzleID?: PuzzleId;
    }
  // If isCustom is false/unspecified and useSaved is true/unspecified:
  // - If saved puzzle is not custom, optionally need puzzleID
  // - If saved puzzle is custom, need customSeed and optionally customIndex
  | {
      isCustom?: false;
      useSaved?: true;
      puzzleID?: PuzzleId;
      customSeed?: string | null;
      customIndex?: number;
    }
  | {
      isCustom?: false;
      useSaved?: true;
      customSeed: string;
      customIndex?: number;
      puzzleID?: PuzzleId;
    }): GameState {
  // only validating the isCustom field since that's all that I'm using here
  const savedIsCustom = useSaved
    ? (getFromStorage("deepSpaceSlimeSavedState", (input) =>
        parseFromGuard(input, hasIsCustom),
      )?.isCustom ?? false)
    : false;

  const baseState =
    (isCustom || savedIsCustom) && customSeed != null
      ? customInit({useSaved, customSeed, customIndex})
      : nonCustomInit({useSaved, puzzleID});

  if (baseState.fullyInitialized) {
    return baseState;
  }

  const puzzle = baseState.puzzle;

  const startIndex = puzzle.indexOf(features.start);
  const path = [startIndex];

  const numbers = puzzle.map(Number).filter(Number.isInteger);
  const maxNumber = numbers.length ? Math.max(...numbers) : 0;

  const validNextIndexes = getValidNextIndexes({
    path,
    puzzle,
    numColumns,
    numRows,
    maxNumber,
    currentCivilians: baseState.civilianHistory[0] ?? [],
    powerCount: 0,
  });

  return {
    ...baseState,
    fullyInitialized: true,
    powerCount: 0,
    keyCount: 0,
    blasterCount: 0,
    numberCount: 0,
    maxNumber,
    validNextIndexes,
    path,
    mouseIsActive: false,
  };
}
