import {hasIsCustom, hasPuzzleID, savedStateValidQ} from "./validateSavedState";
import {allPuzzleIds, firstPuzzleId} from "./puzzles";
import {gameInit} from "./gameInit";

describe("hasPuzzleID", () => {
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  test.each([null, undefined, 1, "test", true, [], (): void => {}])(
    "non-object input is invalid: %p",
    (input) => {
      expect(hasPuzzleID(input)).toBe(false);
    },
  );

  test("empty object is invalid", () => {
    expect(hasPuzzleID({})).toBe(false);
  });

  test("true for known id", () => {
    expect(hasPuzzleID({puzzleID: firstPuzzleId})).toBe(true);
  });

  test("extra keys are ok", () => {
    expect(hasPuzzleID({puzzleID: firstPuzzleId, extra: 1})).toBe(true);
  });

  test("false for unknown id", () => {
    expect(hasPuzzleID({puzzleID: "unknown"})).toBe(false);
  });
});

describe("hasIsCustom", () => {
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  test.each([null, undefined, 1, "test", true, [], (): void => {}])(
    "non-object input is invalid: %p",
    (input) => {
      expect(hasIsCustom(input)).toBe(false);
    },
  );

  test("empty object is invalid", () => {
    expect(hasIsCustom({})).toBe(false);
  });

  test("true for bool isCustom", () => {
    expect(hasIsCustom({isCustom: true})).toBe(true);
    expect(hasIsCustom({isCustom: false})).toBe(true);
  });

  test("extra keys are ok", () => {
    expect(hasIsCustom({isCustom: true, extra: 1})).toBe(true);
  });

  test("false for isCustom non-bool", () => {
    expect(hasIsCustom({isCustom: "true"})).toBe(false);
  });
});

describe("savedStateValidQ (unmocked)", () => {
  const validState = gameInit({
    useSaved: false,
    isCustom: false,
    puzzleID: firstPuzzleId,
  });

  test.each(allPuzzleIds)(
    "fresh state is valid for fresh non-custom puzzle: %s",
    (puzzleID) => {
      const state = gameInit({isCustom: false, useSaved: false, puzzleID});

      expect(savedStateValidQ(state)).toBe(true);
    },
  );

  test.each(allPuzzleIds)(
    "fresh state is valid for fresh jsonified non-custom puzzle: %s",
    (puzzleID) => {
      const state = gameInit({isCustom: false, useSaved: false, puzzleID});

      expect(savedStateValidQ(JSON.parse(JSON.stringify(state)))).toBe(true);
    },
  );

  test.each([
    "isCustom",
    "fullyInitialized",
    "station",
    "roomName",
    "powerCount",
    "keyCount",
    "blasterCount",
    "numberCount",
    "maxNumber",
    "path",
    "validNextIndexes",
    "civilianHistory",
    "puzzleID",
    "puzzle",
  ])("missing required key is invalid: %s", (key) => {
    const state = Object.fromEntries(
      Object.entries(validState).filter(([entryKey]) => entryKey !== key),
    );

    expect(savedStateValidQ(state)).toBe(false);
  });

  test.each([
    "robotStartMood",
    "robotEndMood",
    "winText",
    "startingText",
    "mouseIsActive",
  ])("missing un-required key is still valid: %s", (key) => {
    const state = Object.fromEntries(
      Object.entries(validState).filter(([entryKey]) => entryKey !== key),
    );

    expect(savedStateValidQ(state)).toBe(true);
  });
});
