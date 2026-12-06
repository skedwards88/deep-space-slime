import type {SavedCustomBuildType} from "../components/BuilderContextProvider";
import {parseSavedCustomBuilds} from "./isValidSavedCustomBuild";

describe("parseSavedCustomBuilds", () => {
  const mockedId = "d787b08b-7454-499e-a25c-75047193be7b";

  jest.spyOn(globalThis.crypto, "randomUUID").mockReturnValue(mockedId);

  const validOldBuild = ["test", "12BE1SFJPKDZYXWH13", true, true];

  const convertedOldBuild = {
    roomName: "test",
    encodedPuzzle: "12BE1SFJPKDZYXWH13",
    isValid: true,
    hasSolutions: true,
    id: mockedId,
  };

  const validCustomBuild1 = {
    roomName: "test1",
    encodedPuzzle: "12BE1SFJPKDZYXWH13",
    isValid: true,
    hasSolutions: true,
    id: crypto.randomUUID(),
  };

  const validCustomBuild2 = {
    roomName: "test2",
    encodedPuzzle: "12BE1SFJPKDZYXWH13",
    isValid: false,
    hasSolutions: false,
    id: crypto.randomUUID(),
  };

  test("valid builds are returned", () => {
    expect(
      parseSavedCustomBuilds([validCustomBuild1, validCustomBuild2]),
    ).toStrictEqual([validCustomBuild1, validCustomBuild2]);
  });

  test("JSONified valid builds are returned", () => {
    const JSONifiedSavedState: unknown = JSON.parse(
      JSON.stringify([validCustomBuild1, validCustomBuild2]),
    );
    expect(parseSavedCustomBuilds(JSONifiedSavedState)).toStrictEqual([
      validCustomBuild1,
      validCustomBuild2,
    ]);
  });

  test("empty array is returned", () => {
    expect(parseSavedCustomBuilds([])).toStrictEqual([]);
  });

  // eslint-disable-next-line @typescript-eslint/no-empty-function
  test.each([null, undefined, 1, "test", true, {}, (): void => {}])(
    "invalid top-level input is returned as undefined: %p",
    (input) => {
      expect(parseSavedCustomBuilds(input)).toBe(undefined);
    },
  );

  // eslint-disable-next-line @typescript-eslint/no-empty-function
  test.each([null, undefined, 1, "test", true, {}, (): void => {}])(
    "array of invalid input is returned as undefined: %p",
    (input) => {
      expect(parseSavedCustomBuilds(input)).toBe(undefined);
    },
  );

  // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
  test.each(Object.keys(validCustomBuild1) as (keyof SavedCustomBuildType)[])(
    "build with missing key is omitted: %s",
    (key) => {
      const clone = structuredClone(validCustomBuild1);
      // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
      delete clone[key];

      expect(parseSavedCustomBuilds([clone])).toStrictEqual([]);

      expect(
        parseSavedCustomBuilds([clone, validCustomBuild1, validCustomBuild2]),
      ).toStrictEqual([validCustomBuild1, validCustomBuild2]);
    },
  );

  test("build with extra key is retained", () => {
    const withExtraKey = {...validCustomBuild1, extra: 1};

    expect(parseSavedCustomBuilds([withExtraKey])).toStrictEqual([
      withExtraKey,
    ]);

    expect(
      parseSavedCustomBuilds([
        withExtraKey,
        validCustomBuild1,
        validCustomBuild2,
      ]),
    ).toStrictEqual([withExtraKey, validCustomBuild1, validCustomBuild2]);
  });

  test.each(["test!", "test_1", true, null, undefined])(
    "build with invalid room name is omitted: %p",
    (input) => {
      const invalidBuild = {...validCustomBuild1, roomName: input};

      expect(parseSavedCustomBuilds([invalidBuild])).toStrictEqual([]);

      expect(
        parseSavedCustomBuilds([
          invalidBuild,
          validCustomBuild1,
          validCustomBuild2,
        ]),
      ).toStrictEqual([validCustomBuild1, validCustomBuild2]);
    },
  );

  test.each([
    "TEST",
    "test-1",
    "Test Space",
    "Test 1",
    "test-room-name1 with space",
    "1",
    "-",
    " ",
    "",
  ])("build with valid room name is retained: %p", (input) => {
    const testedBuild = {...validCustomBuild1, roomName: input};

    expect(parseSavedCustomBuilds([testedBuild])).toStrictEqual([testedBuild]);

    expect(
      parseSavedCustomBuilds([
        testedBuild,
        validCustomBuild1,
        validCustomBuild2,
      ]),
    ).toStrictEqual([testedBuild, validCustomBuild1, validCustomBuild2]);
  });

  test.each(["1BJQBF", true, null, undefined])(
    "build with invalid encodedPuzzle is omitted: %p",
    (input) => {
      const invalidBuild = {...validCustomBuild1, encodedPuzzle: input};

      expect(parseSavedCustomBuilds([invalidBuild])).toStrictEqual([]);

      expect(
        parseSavedCustomBuilds([
          invalidBuild,
          validCustomBuild1,
          validCustomBuild2,
        ]),
      ).toStrictEqual([validCustomBuild1, validCustomBuild2]);
    },
  );

  test.each([
    "1BESFJPKDZYXWH",
    "12BE1SFJPKDZYXWH13",
    "1BESFJPKDZYXCH",
    " ",
    "",
  ])("build with valid encodedPuzzle is retained: %p", (input) => {
    const testedBuild = {...validCustomBuild1, encodedPuzzle: input};

    expect(parseSavedCustomBuilds([testedBuild])).toStrictEqual([testedBuild]);

    expect(
      parseSavedCustomBuilds([
        testedBuild,
        validCustomBuild1,
        validCustomBuild2,
      ]),
    ).toStrictEqual([testedBuild, validCustomBuild1, validCustomBuild2]);
  });

  test.each(["true", 1, null, undefined])(
    "build with invalid isValid is omitted: %p",
    (input) => {
      const invalidBuild = {...validCustomBuild1, isValid: input};

      expect(parseSavedCustomBuilds([invalidBuild])).toStrictEqual([]);

      expect(
        parseSavedCustomBuilds([
          invalidBuild,
          validCustomBuild1,
          validCustomBuild2,
        ]),
      ).toStrictEqual([validCustomBuild1, validCustomBuild2]);
    },
  );

  test.each([true, false])(
    "build with valid isValid is retained: %p",
    (input) => {
      const testedBuild = {...validCustomBuild1, isValid: input};

      expect(parseSavedCustomBuilds([testedBuild])).toStrictEqual([
        testedBuild,
      ]);

      expect(
        parseSavedCustomBuilds([
          testedBuild,
          validCustomBuild1,
          validCustomBuild2,
        ]),
      ).toStrictEqual([testedBuild, validCustomBuild1, validCustomBuild2]);
    },
  );

  test.each(["true", 1, null, undefined])(
    "build with invalid hasSolutions is omitted: %p",
    (input) => {
      const invalidBuild = {...validCustomBuild1, hasSolutions: input};

      expect(parseSavedCustomBuilds([invalidBuild])).toStrictEqual([]);

      expect(
        parseSavedCustomBuilds([
          invalidBuild,
          validCustomBuild1,
          validCustomBuild2,
        ]),
      ).toStrictEqual([validCustomBuild1, validCustomBuild2]);
    },
  );

  test.each([true, false])(
    "build with valid hasSolutions is retained: %p",
    (input) => {
      const testedBuild = {...validCustomBuild1, hasSolutions: input};

      expect(parseSavedCustomBuilds([testedBuild])).toStrictEqual([
        testedBuild,
      ]);

      expect(
        parseSavedCustomBuilds([
          testedBuild,
          validCustomBuild1,
          validCustomBuild2,
        ]),
      ).toStrictEqual([testedBuild, validCustomBuild1, validCustomBuild2]);
    },
  );

  test.each([true, 1, null, undefined, [], {}, ["1"], {test: "test"}])(
    "build with invalid id is omitted: %p",
    (input) => {
      const invalidBuild = {...validCustomBuild1, id: input};

      expect(parseSavedCustomBuilds([invalidBuild])).toStrictEqual([]);

      expect(
        parseSavedCustomBuilds([
          invalidBuild,
          validCustomBuild1,
          validCustomBuild2,
        ]),
      ).toStrictEqual([validCustomBuild1, validCustomBuild2]);
    },
  );

  test.each(["test", crypto.randomUUID()])(
    "build with valid id is retained: %p",
    (input) => {
      const testedBuild = {...validCustomBuild1, id: input};

      expect(parseSavedCustomBuilds([testedBuild])).toStrictEqual([
        testedBuild,
      ]);

      expect(
        parseSavedCustomBuilds([
          testedBuild,
          validCustomBuild1,
          validCustomBuild2,
        ]),
      ).toStrictEqual([testedBuild, validCustomBuild1, validCustomBuild2]);
    },
  );

  test.each([
    // double brackets required for jest
    [[[...validOldBuild, true], validOldBuild, validOldBuild]],
    [[validOldBuild.slice(0, 0), validOldBuild, validOldBuild]],
    [[validOldBuild.slice(0, 1), validOldBuild, validOldBuild]],
    [[validOldBuild.slice(0, 2), validOldBuild, validOldBuild]],
    [[validOldBuild.slice(0, 3), validOldBuild, validOldBuild]],
  ])("legacy entries of wrong length are omitted: %p", (input) => {
    expect(parseSavedCustomBuilds(input)).toStrictEqual([
      convertedOldBuild,
      convertedOldBuild,
    ]);
  });

  test.each([
    // double brackets required for jest
    // room
    [[1, "good", true, true]],
    [[true, "good", true, true]],
    [[null, "good", true, true]],
    [[undefined, "good", true, true]],
    [[["true"], "good", true, true]],
    // puzzle
    [["good", 1, true, true]],
    [["good", true, true, true]],
    [["good", null, true, true]],
    [["good", undefined, true, true]],
    [["good", ["true"], true, true]],
    // isValid
    [["good", "good", "true", true]],
    [["good", "good", 1, true]],
    [["good", "good", null, true]],
    [["good", "good", undefined, true]],
    // hasSolutions
    [["good", "good", true, "true"]],
    [["good", "good", true, 1]],
    [["good", "good", true, null]],
    [["good", "good", true, undefined]],
  ])("legacy entries with wrong type are omitted: %p", (input) => {
    expect(
      parseSavedCustomBuilds([input, validOldBuild, validOldBuild]),
    ).toStrictEqual([convertedOldBuild, convertedOldBuild]);
  });

  test("already converted builds are untouched", () => {
    expect(parseSavedCustomBuilds([convertedOldBuild])).toStrictEqual([
      convertedOldBuild,
    ]);

    expect(
      parseSavedCustomBuilds([validOldBuild, convertedOldBuild]),
    ).toStrictEqual([convertedOldBuild, convertedOldBuild]);
  });
});
