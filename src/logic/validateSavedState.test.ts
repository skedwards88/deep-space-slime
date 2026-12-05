import {hasIsCustom, hasPuzzleID, savedStateValidQ} from "./validateSavedState";
import type {PuzzleId} from "./puzzles";
import {puzzles} from "./puzzles";
import type {FeatureValue} from "./features";
import {features} from "./features";
import {convertStringToPuzzle} from "./convertPuzzleString";
import type {GameState} from "./gameInit";

jest.mock("./puzzles", () => ({
  puzzles: {
    mockedNoCivilians: {
      station: "Stasis pod",
      roomName: "2",
      startingText: "Some starting text stasis 2",
      winText: "Some win text stasis 2",
      robotStartMood: "happy",
      robotEndMood: "happy",
      puzzleStringWithCivilians: "17EBB4B1B4BBF4B6S17",
      nextPuzzle: "campaign/quarantine/entry",
      type: "Campaign",
    },
    mocked2: {
      station: "Stasis pod",
      roomName: "1",
      startingText:
        "Wake up! The DEEP SPACE SLIME has escaped its containment and everyone else is dead… Oopsie daisy! Drag or tap next to your figure on the map interface to exit your stasis pod and move to the exit hatch.",
      winText:
        "It looks like the slime is following you! We'll have to keep moving.",
      robotStartMood: "happy",
      robotEndMood: "happy",
      puzzleStringWithCivilians: "17E6F5ABB5BBBBBBBSB16",
      nextPuzzle: "campaign/stasis_bay/stasis_pod",
      type: "Campaign",
    },
    mockedCivilians: {
      station: "Stasis pod",
      roomName: "2",
      startingText: "Some starting text stasis 2",
      winText: "Some win text stasis 2",
      robotStartMood: "happy",
      robotEndMood: "happy",
      puzzleStringWithCivilians: "1BCB13EBB4B1B4BBF4B6S17",
      nextPuzzle: "campaign/quarantine/entry",
      type: "Campaign",
    },
  },
}));

describe("savedStateValidQ", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- test IDs aren't actual puzzle IDs
  const puzzleID = "mockedNoCivilians" as PuzzleId;

  const puzzleStringWithCivilians = puzzles[puzzleID].puzzleStringWithCivilians;
  const puzzle = convertStringToPuzzle(puzzleStringWithCivilians);

  const validNonCustomState: GameState = {
    isCustom: false,
    customIndex: undefined,
    puzzleID,
    puzzle,
    station: "test",
    roomName: "test",
    startingText: "test",
    winText: "test",
    robotStartMood: "happy",
    robotEndMood: "happy",
    powerCount: 1,
    keyCount: 1,
    blasterCount: 1,
    numberCount: 1,
    maxNumber: 1,
    validNextIndexes: [3, 4, 5],
    path: [0, 1, 2, 18],
    mouseIsActive: false,
    civilianHistory: [[], [], [], []],
    fullyInitialized: true,
  };

  const validCustomState: GameState = {
    isCustom: true,
    customIndex: 5,
    puzzleID: "custom",
    puzzle,
    station: "test",
    roomName: "test",
    startingText: "test",
    winText: "test",
    robotStartMood: "happy",
    robotEndMood: "happy",
    powerCount: 1,
    keyCount: 1,
    blasterCount: 1,
    numberCount: 1,
    maxNumber: 1,
    validNextIndexes: [3, 4, 5],
    path: [0, 1, 2],
    mouseIsActive: false,
    civilianHistory: [[], [], []],
    fullyInitialized: true,
  };

  const validNonCustomStateWithCivilians = {
    ...validNonCustomState,
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- test IDs aren't actual puzzle IDs
    puzzleID: "mockedCivilians" as PuzzleId,
    puzzle: convertStringToPuzzle(
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- test IDs aren't actual puzzle IDs
      puzzles["mockedCivilians" as PuzzleId].puzzleStringWithCivilians,
    ),
    civilianHistory: [[2], [1]],
    path: [0, 18],
  };

  test("returns true for a valid non-custom saved state", () => {
    expect(savedStateValidQ(validNonCustomState)).toBe(true);
  });

  test("returns true for a valid custom saved state", () => {
    expect(savedStateValidQ(validCustomState)).toBe(true);
  });

  test("returns true for a valid custom saved state with civilians", () => {
    expect(savedStateValidQ(validNonCustomStateWithCivilians)).toBe(true);
  });

  test("returns false for null saved state", () => {
    expect(savedStateValidQ(null)).toBe(false);
  });

  test("returns false for non-object saved state", () => {
    expect(savedStateValidQ("invalid")).toBe(false);
  });

  test("returns false for no puzzle", () => {
    const state = {...validNonCustomState, puzzle: undefined};
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for puzzle of wrong dimension", () => {
    const state = {
      ...validCustomState,
      puzzle: [features.outer, features.blaster],
    };
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for unknown isCustom", () => {
    const state = {...validCustomState, isCustom: undefined};
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for custom without customIndex", () => {
    const state = {...validCustomState, customIndex: undefined};
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for custom with invalid customIndex", () => {
    const state = {...validCustomState, customIndex: -4};
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for non custom with customIndex", () => {
    const state = {...validNonCustomState, customIndex: 4};
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for invalid puzzleID", () => {
    const state = {...validNonCustomState, puzzleID: "does/not/exist"};
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for invalid puzzleID (for custom)", () => {
    const state = {...validCustomState, puzzleID: "not-custom"};
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for mismatched puzzle", () => {
    const state = {
      ...validNonCustomState,
      puzzle: convertStringToPuzzle(
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- test IDs aren't actual puzzle IDs
        puzzles["mocked2" as PuzzleId].puzzleStringWithCivilians,
      ),
    };
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for puzzle with invalid feature (custom)", () => {
    const newPuzzle = [...validCustomState.puzzle];
    // casting to bypass the TS error so can test invalid input
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- test IDs aren't actual puzzle IDs
    newPuzzle[1] = "desk" as unknown as FeatureValue;
    const state = {...validCustomState, puzzle: newPuzzle};
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for invalid path (non-array)", () => {
    const state = {...validNonCustomState, path: "1"};
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for invalid path (contains non-integers)", () => {
    const state = {...validNonCustomState, path: [0, "2", 2]};
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for invalid acquired powers (non-integers)", () => {
    const state = {...validNonCustomState, powerCount: "3"};
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for invalid acquired keys (non-integers)", () => {
    const state = {...validNonCustomState, keyCount: "3"};
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for invalid acquired blasters (non-integers)", () => {
    const state = {...validNonCustomState, blasterCount: "3"};
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for invalid acquired terminals (non-integers)", () => {
    const state = {...validNonCustomState, numberCount: "3"};
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for invalid maxNumber (non-integers)", () => {
    const state = {...validNonCustomState, maxNumber: "3"};
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for invalid validNextIndexes (non-array)", () => {
    const state = {...validNonCustomState, validNextIndexes: "4"};
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for invalid validNextIndexes (contains non-integers)", () => {
    const state = {...validNonCustomState, validNextIndexes: [3, "4", 5]};
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for invalid civilianHistory (non-array)", () => {
    const state = {...validNonCustomStateWithCivilians, civilianHistory: 20};
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for invalid civilians in civilianHistory (non-array)", () => {
    const state = {...validNonCustomStateWithCivilians, civilianHistory: [20]};
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for civilianHistory length not matching path length", () => {
    const state = {...validNonCustomStateWithCivilians, civilianHistory: [[2]]};
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for civilianHistory with invalid number of civilians (added)", () => {
    const state = {
      ...validNonCustomStateWithCivilians,
      civilianHistory: [[2], [2, 4]],
    };
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for civilianHistory with invalid number of civilians (removed)", () => {
    const state = {
      ...validNonCustomStateWithCivilians,
      civilianHistory: [[2], []],
    };
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for mismatched starting civilians", () => {
    const state = {
      ...validNonCustomStateWithCivilians,
      civilianHistory: [[1], [2]],
    };
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for invalid civilians in civilianHistory (contains non-integers)", () => {
    const state = {
      ...validNonCustomStateWithCivilians,
      civilianHistory: [[2], ["18"]],
    };
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for invalid civilians in civilianHistory (out of range)", () => {
    const state = {
      ...validNonCustomStateWithCivilians,
      civilianHistory: [[2], [63]],
    };
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for invalid civilians in civilianHistory (negative)", () => {
    const state = {
      ...validNonCustomStateWithCivilians,
      civilianHistory: [[2], [-2]],
    };
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for invalid civilians in civilianHistory (on forbidden feature)", () => {
    const state = {
      ...validNonCustomStateWithCivilians,
      civilianHistory: [[2], [5]],
    };
    expect(savedStateValidQ(state)).toBe(false);
  });

  test("returns false for invalid civilians in civilianHistory (on slime space)", () => {
    const state = {
      ...validNonCustomStateWithCivilians,
      civilianHistory: [[2], [18]],
    };
    expect(savedStateValidQ(state)).toBe(false);
  });
});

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
    expect(hasPuzzleID({puzzleID: "mocked2"})).toBe(true);
  });

  test("extra keys are ok", () => {
    expect(hasPuzzleID({puzzleID: "mocked2", extra: 1})).toBe(true);
  });

  test("false for unknown id", () => {
    expect(hasPuzzleID({puzzleID: "unknown"})).toBe(false);
  });

  test("false for custom", () => {
    expect(hasPuzzleID({puzzleID: "custom"})).toBe(false);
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
