import {isValidSavedCustomBuild} from "./isValidSavedCustomBuild";

describe("isValidSavedCustomBuild", () => {
  const basicValid = ["test", "12BE1SFJPKDZYXWH13", true, true];

  // eslint-disable-next-line @typescript-eslint/no-empty-function
  test.each([null, undefined, 1, {}, "test", true, (): void => {}])(
    "non-array input is invalid: %p",
    (input) => {
      expect(isValidSavedCustomBuild(input)).toBe(false);
    },
  );

  test.each([
    // double brackets required for jest
    [[...basicValid, true]],
    [basicValid.slice(0, 0)],
    [basicValid.slice(0, 1)],
    [basicValid.slice(0, 2)],
    [basicValid.slice(0, 3)],
  ])("wrong length input fails: %p", (input) => {
    expect(isValidSavedCustomBuild(input)).toBe(false);
  });

  test.each(["test!", "test_1", true, null, undefined])(
    "invalid room name fails: %p",
    (input) => {
      const updatedInput: unknown[] = [...basicValid];
      updatedInput[0] = input;
      expect(isValidSavedCustomBuild(updatedInput)).toBe(false);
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
  ])("valid room name passes: %p", (input) => {
    const updatedInput = [...basicValid];
    updatedInput[0] = input;
    expect(isValidSavedCustomBuild(updatedInput)).toBe(true);
  });

  test.each(["1BJQBF", true, null, undefined])(
    "invalid puzzle string fails: %p",
    (input) => {
      const updatedInput: unknown[] = [...basicValid];
      updatedInput[1] = input;
      expect(isValidSavedCustomBuild(updatedInput)).toBe(false);
    },
  );

  test.each([
    "1BESFJPKDZYXWH",
    "12BE1SFJPKDZYXWH13",
    "1BESFJPKDZYXCH",
    " ",
    "",
  ])("valid puzzle string passes: %p", (input) => {
    const updatedInput = [...basicValid];
    updatedInput[1] = input;
    expect(isValidSavedCustomBuild(updatedInput)).toBe(true);
  });

  test.each(["true", 1, null, undefined])(
    "invalid isValid fails: %p",
    (input) => {
      const updatedInput: unknown[] = [...basicValid];
      updatedInput[2] = input;
      expect(isValidSavedCustomBuild(updatedInput)).toBe(false);
    },
  );

  test.each([true, false])("valid isValid passes: %p", (input) => {
    const updatedInput = [...basicValid];
    updatedInput[2] = input;
    expect(isValidSavedCustomBuild(updatedInput)).toBe(true);
  });

  test.each(["true", 1, null, undefined])(
    "invalid hasSolutions fails: %p",
    (input) => {
      const updatedInput: unknown[] = [...basicValid];
      updatedInput[3] = input;
      expect(isValidSavedCustomBuild(updatedInput)).toBe(false);
    },
  );

  test.each([true, false])("valid hasSolutions passes: %p", (input) => {
    const updatedInput = [...basicValid];
    updatedInput[3] = input;
    expect(isValidSavedCustomBuild(updatedInput)).toBe(true);
  });

  test("valid input passes", () => {
    expect(isValidSavedCustomBuild(basicValid)).toBe(true);
  });
});
