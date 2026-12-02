import type {SavedCustomBuildType} from "../components/BuilderContextProvider";
import {convertStringToPuzzle} from "./convertPuzzleString";

export const ROOM_NAME_REGEX = /^[a-zA-Z0-9- ]*$/;

export function isValidSavedCustomBuild(
  input: unknown,
): input is SavedCustomBuildType {
  if (!Array.isArray(input) || input.length !== 4) {
    return false;
  }

  const [roomName, encodedPuzzle, isValid, hasSolutions] = input as unknown[];

  if (
    typeof roomName !== "string" ||
    typeof encodedPuzzle !== "string" ||
    typeof isValid !== "boolean" ||
    typeof hasSolutions !== "boolean"
  ) {
    return false;
  }

  if (!ROOM_NAME_REGEX.test(roomName)) {
    return false;
  }

  try {
    convertStringToPuzzle(encodedPuzzle);
  } catch {
    return false;
  }

  return true;
}
