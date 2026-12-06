import type {Validators} from "@skedwards88/shared-components/src/logic/validators";
import {validateObject} from "@skedwards88/shared-components/src/logic/validators";
import type {SavedCustomBuildType} from "../components/BuilderContextProvider";
import {convertStringToPuzzle} from "./convertPuzzleString";

export const ROOM_NAME_REGEX = /^[a-zA-Z0-9- ]*$/;

function isValidRoomName(input: unknown): input is string {
  return typeof input === "string" && ROOM_NAME_REGEX.test(input);
}

function isValidEncodedPuzzle(input: unknown): input is string {
  if (typeof input !== "string") {
    return false;
  }

  try {
    convertStringToPuzzle(input);
  } catch {
    return false;
  }

  return true;
}

const customBuildValidators: Validators<SavedCustomBuildType> = {
  id: (input): input is string => typeof input === "string",
  hasSolutions: (input): input is boolean => typeof input === "boolean",
  isValid: (input): input is boolean => typeof input === "boolean",
  roomName: isValidRoomName,
  encodedPuzzle: isValidEncodedPuzzle,
};

export function parseSavedCustomBuilds(
  input: unknown,
): SavedCustomBuildType[] | undefined {
  if (!Array.isArray(input)) {
    return undefined;
  }

  return input
    .flatMap((entry) => parseCustomBuild(entry))
    .filter((i) => i !== undefined);
}

// Converts old builds from array to object and adds id
// Drops any invalid builds
function parseCustomBuild(
  customBuild: unknown,
): SavedCustomBuildType | undefined {
  // Old format was [roomName, encodedPuzzle, isValid, hasSolutions]
  if (Array.isArray(customBuild)) {
    if (customBuild.length !== 4) {
      return undefined;
    }

    const [roomName, encodedPuzzle, isValid, hasSolutions] =
      customBuild as unknown[];

    const convertedBuild = {
      roomName,
      encodedPuzzle,
      isValid,
      hasSolutions,
      id: crypto.randomUUID(),
    };

    return validateObject(convertedBuild, customBuildValidators)
      ? convertedBuild
      : undefined;
  }

  // Otherwise treat as new format
  return validateObject(customBuild, customBuildValidators)
    ? customBuild
    : undefined;
}
