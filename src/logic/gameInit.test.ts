import "jest-localstorage-mock";
import {gameInit} from "./gameInit";
import type {PuzzleId} from "./puzzles";
import {firstPuzzleId, puzzles} from "./puzzles";
import {
  convertPuzzleToString,
  convertStringToPuzzle,
} from "./convertPuzzleString";
import {numColumns, numRows} from "./constants";
import {features} from "./features";
// for mocks:
import * as getValidNextIndexes from "./getValidNextIndexes";
import * as getAllValidPaths from "./getAllValidPaths";
import * as validateSavedStateModule from "./validateSavedState";

describe("gameInit saved state usage", () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  test("returns saved state (except sets mouseIsActive to false and overwrites some fields) if useSaved is true and saved state is valid", () => {
    jest.spyOn(validateSavedStateModule, "parseSavedState").mockImplementation(
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
      (input) => input as validateSavedStateModule.PersistedState,
    );

    const savedState = {
      puzzleID: "campaign/quarantine/entry" as PuzzleId,
      isCustom: false,
      powerCount: 5,
      fullyInitialized: true,
    };

    localStorage.setItem(
      "deepSpaceSlimeSavedState",
      JSON.stringify(savedState),
    );

    const result = gameInit({
      useSaved: true,
      puzzleID: "campaign/stasis_bay/life_support",
    });

    expect(result).toStrictEqual({
      ...savedState,
      mouseIsActive: false,
      station: puzzles[savedState.puzzleID].station,
      roomName: puzzles[savedState.puzzleID].roomName,
      startingText: puzzles[savedState.puzzleID].startingText,
      winText: puzzles[savedState.puzzleID].winText,
      robotStartMood: puzzles[savedState.puzzleID].robotStartMood,
      robotEndMood: puzzles[savedState.puzzleID].robotEndMood,
      fullyInitialized: true,
    });
  });

  test("ignores saved state if useSaved is true but saved state is invalid", () => {
    jest
      .spyOn(validateSavedStateModule, "parseSavedState")
      .mockImplementation(() => undefined);

    const savedState = {some: "state"};
    localStorage.setItem(
      "deepSpaceSlimeSavedState",
      JSON.stringify(savedState),
    );

    const result = gameInit({
      useSaved: true,
      puzzleID: "campaign/quarantine/entry",
    });

    expect(result).not.toStrictEqual(savedState);
  });

  test("uses the saved ID if useSaved is true and the saved puzzle is not custom but the saved state is invalid", () => {
    jest
      .spyOn(validateSavedStateModule, "parseSavedState")
      .mockImplementation(() => undefined);

    const savedID = "campaign/quarantine/entry";
    const savedState = {isCustom: false, puzzleID: savedID, some: "state"};
    localStorage.setItem(
      "deepSpaceSlimeSavedState",
      JSON.stringify(savedState),
    );

    const result = gameInit({
      useSaved: true,
      puzzleID: "campaign/quarantine/scanner",
    });

    expect(result).not.toStrictEqual(savedState);
    expect(result.puzzleID).toBe(savedID);
  });

  test("ignores saved state if useSaved is false", () => {
    jest.spyOn(validateSavedStateModule, "parseSavedState").mockImplementation(
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
      (input) => input as validateSavedStateModule.PersistedState,
    );

    const savedState = {some: "state"};
    localStorage.setItem(
      "deepSpaceSlimeSavedState",
      JSON.stringify(savedState),
    );

    const result = gameInit({
      useSaved: false,
      puzzleID: "campaign/quarantine/entry",
    });

    expect(result).toHaveProperty("puzzleID", "campaign/quarantine/entry");
  });

  test("uses default values when no arguments are provided", () => {
    const result = gameInit({});

    expect(result).toHaveProperty("puzzleID", firstPuzzleId);
    expect(result).toHaveProperty("isCustom", false);
  });

  test("returns correct structure for new non-custom game", () => {
    const puzzleID = "campaign/quarantine/entry";
    const puzzleStringWithCivilians =
      puzzles[puzzleID].puzzleStringWithCivilians;
    const puzzle = convertStringToPuzzle(puzzleStringWithCivilians);
    const startIndex = puzzle.indexOf(features.start);
    const path = [startIndex];
    const numbers = puzzle.map(Number).filter(Number.isInteger);
    const maxNumber = numbers.length ? Math.max(...numbers) : 0;
    const validNextIndexes = [1, 2, 3]; // Mocked value

    const getValidNextIndexesSpy = jest
      .spyOn(getValidNextIndexes, "getValidNextIndexes")
      .mockReturnValue(validNextIndexes);

    const result = gameInit({useSaved: false, puzzleID});

    expect(result).toStrictEqual({
      isCustom: false,
      station: puzzles[puzzleID].station,
      roomName: puzzles[puzzleID].roomName,
      startingText: puzzles[puzzleID].startingText,
      winText: puzzles[puzzleID].winText,
      robotStartMood: puzzles[puzzleID].robotStartMood,
      robotEndMood: puzzles[puzzleID].robotEndMood,
      puzzle,
      powerCount: 0,
      keyCount: 0,
      blasterCount: 0,
      numberCount: 0,
      maxNumber,
      validNextIndexes,
      path,
      mouseIsActive: false,
      puzzleID,
      civilianHistory: [[]],
      fullyInitialized: true,
    });
    expect(getValidNextIndexesSpy).toHaveBeenCalledWith({
      path,
      puzzle,
      numColumns,
      numRows,
      maxNumber,
      currentCivilians: result.civilianHistory[0],
      powerCount: 0,
    });
  });

  test("returns correct structure for new custom game", () => {
    const puzzleStringWithCivilians =
      puzzles["campaign/quarantine/entry"].puzzleStringWithCivilians;
    const puzzle = convertStringToPuzzle(puzzleStringWithCivilians);
    const encodedPuzzle = convertPuzzleToString(puzzle);
    const startIndex = puzzle.indexOf(features.start);
    const path = [startIndex];
    const numbers = puzzle.map(Number).filter(Number.isInteger);
    const maxNumber = numbers.length ? Math.max(...numbers) : 0;
    const validNextIndexes = [1, 2, 3]; // Mocked value

    const customIndex = 4;

    const getValidNextIndexesSpy = jest
      .spyOn(getValidNextIndexes, "getValidNextIndexes")
      .mockReturnValue(validNextIndexes);
    jest.spyOn(getAllValidPaths, "getAllValidPaths").mockReturnValue([[1, 2]]);

    const result = gameInit({
      useSaved: false,
      isCustom: true,
      customIndex,
      customSeed: `custom-Test+custom+room_${encodedPuzzle}`,
    });

    expect(result).toStrictEqual({
      isCustom: true,
      customIndex,
      station: "Custom Simulation",
      roomName: "Test custom room",
      startingText: "This is a custom puzzle built by a human subject.",
      winText:
        "You solved the custom puzzle! You can edit or share the custom puzzle, or return to the main game.",
      robotStartMood: "happy",
      robotEndMood: "happy",
      puzzle,
      powerCount: 0,
      keyCount: 0,
      blasterCount: 0,
      numberCount: 0,
      maxNumber,
      validNextIndexes,
      path,
      mouseIsActive: false,
      puzzleID: "custom",
      civilianHistory: [[]],
      fullyInitialized: true,
    });
    expect(getValidNextIndexesSpy).toHaveBeenCalledWith({
      path,
      puzzle,
      numColumns,
      numRows,
      maxNumber,
      currentCivilians: result.civilianHistory[0],
      powerCount: 0,
    });
  });
});
