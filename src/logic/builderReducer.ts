import type {BuilderState} from "./builderInit";
import {builderInit} from "./builderInit";
import {validateCustomPuzzle} from "./validateCustomPuzzle";
import {defaultBuilderMessage} from "./constants";
import type {FeatureValue, PuzzleArray} from "./features";
import {limitedFeatures, features} from "./features";
import type {SavedCustomBuild} from "../components/BuilderContextProvider";
import {convertPuzzleToString} from "./convertPuzzleString";
import {arraysMatchQ} from "@skedwards88/word_logic";

export type BuilderPayload =
  | {action: "selectFeature"; newFeature: FeatureValue}
  | {
      action: "modifyPuzzle";
      isMouse: boolean;
      index: number;
      replacedFeature: FeatureValue;
    }
  | {action: "setMouseIsActive"; mouseIsActive: boolean}
  | {action: "validate"}
  | {action: "cancelValidation"}
  | {action: "editName"; roomName: string}
  | {action: "newCustom"}
  | {
      action: "editCustom";
      puzzleWithCivilians: PuzzleArray;
      roomName: string;
      id: string;
    };

export type SavedBuildsPayload =
  | {action: "deleteCustomBuild"; id: string}
  | {action: "copyCustomBuild"; id: string}
  | {action: "markCustomBuildAsSolved"; id: string};

export type ComboPayload = BuilderPayload | SavedBuildsPayload;

type ComboState = {
  builderState: BuilderState;
  savedCustomBuilds: SavedCustomBuild[];
};

export function builderReducer(
  comboState: ComboState,
  payload: ComboPayload,
): ComboState {
  const oldSavedCustomBuilds = comboState.savedCustomBuilds;

  if (
    payload.action === "deleteCustomBuild" ||
    payload.action === "copyCustomBuild" ||
    payload.action === "markCustomBuildAsSolved"
  ) {
    return {
      ...comboState,
      savedCustomBuilds: underlyingSavedBuildsReducer(
        oldSavedCustomBuilds,
        payload,
      ),
    };
  }

  const oldBuilderState = comboState.builderState;

  const newBuilderState = underlyingBuilderReducer(oldBuilderState, payload);

  if (
    oldBuilderState.isValid === newBuilderState.isValid &&
    oldBuilderState.roomName === newBuilderState.roomName &&
    arraysMatchQ(
      oldBuilderState.puzzleWithCivilians,
      newBuilderState.puzzleWithCivilians,
    )
  ) {
    return {...comboState, builderState: newBuilderState};
  }

  const indexToUpdate = oldSavedCustomBuilds.findIndex(
    (entry) => entry.id === newBuilderState.id,
  );

  const newSavedCustomBuilds =
    indexToUpdate === -1
      ? [
          ...oldSavedCustomBuilds,
          {
            id: newBuilderState.id,
            roomName: newBuilderState.roomName,
            encodedPuzzle: convertPuzzleToString(
              newBuilderState.puzzleWithCivilians,
            ),
            isValid: newBuilderState.isValid,
            hasSolutions: false,
          },
        ]
      : oldSavedCustomBuilds.map((entry) =>
          entry.id === newBuilderState.id
            ? {
                ...entry,
                roomName: newBuilderState.roomName,
                encodedPuzzle: convertPuzzleToString(
                  newBuilderState.puzzleWithCivilians,
                ),
                isValid: newBuilderState.isValid,
              }
            : entry,
        );

  return {
    builderState: newBuilderState,
    savedCustomBuilds: newSavedCustomBuilds,
  };
}

function underlyingBuilderReducer(
  currentBuilderState: BuilderState,
  payload: BuilderPayload,
): BuilderState {
  switch (payload.action) {
    case "selectFeature": {
      return {...currentBuilderState, activeFeature: payload.newFeature};
    }
    case "modifyPuzzle": {
      // Return early if this was triggered by the mouse entering but the mouse is not depressed
      if (payload.isMouse && !currentBuilderState.mouseIsActive) {
        return currentBuilderState;
      }

      const newPuzzle = [...currentBuilderState.puzzleWithCivilians];
      newPuzzle[payload.index] = currentBuilderState.activeFeature;

      // If a limited feature is being added, remove the feature from the options and change the active feature to basic
      let newRemainingLimitedFeatures =
        currentBuilderState.remainingLimitedFeatures;
      let newActiveFeature = currentBuilderState.activeFeature;

      if (
        currentBuilderState.remainingLimitedFeatures.includes(
          currentBuilderState.activeFeature,
        )
      ) {
        newRemainingLimitedFeatures =
          currentBuilderState.remainingLimitedFeatures.filter(
            (feature) => feature !== currentBuilderState.activeFeature,
          );
        newActiveFeature = features.basic;
      }

      // If a limited feature is being replaced, add the feature back to the options
      if (
        (limitedFeatures as readonly FeatureValue[]).includes(
          payload.replacedFeature,
        )
      ) {
        newRemainingLimitedFeatures.push(payload.replacedFeature);
        newRemainingLimitedFeatures.sort();
      }

      return {
        ...currentBuilderState,
        puzzleWithCivilians: newPuzzle,
        remainingLimitedFeatures: newRemainingLimitedFeatures,
        activeFeature: newActiveFeature,
        isValid: false,
        message: defaultBuilderMessage,
      };
    }
    case "setMouseIsActive": {
      if (currentBuilderState.mouseIsActive === payload.mouseIsActive) {
        return currentBuilderState;
      }
      return {...currentBuilderState, mouseIsActive: payload.mouseIsActive};
    }
    case "validate": {
      const {isValid, message} = validateCustomPuzzle({
        puzzleWithCivilians: currentBuilderState.puzzleWithCivilians,
      });

      return {...currentBuilderState, isValid, message};
    }
    case "cancelValidation": {
      // Changing isValid will trigger the useEffect hook in the context provider that runs the validation worker
      return {
        ...currentBuilderState,
        isValid: false,
        message: defaultBuilderMessage,
      };
    }
    case "editName": {
      return {...currentBuilderState, roomName: payload.roomName};
    }
    case "newCustom": {
      return builderInit({});
    }
    case "editCustom": {
      return builderInit({
        puzzleWithCivilians: payload.puzzleWithCivilians,
        roomName: payload.roomName,
        id: payload.id,
      });
    }

    default: {
      const unknownAction: never = payload;
      console.warn(
        `unknown action: ${(unknownAction as {action: string}).action}`,
      );
      return currentBuilderState;
    }
  }
}

function underlyingSavedBuildsReducer(
  savedCustomBuilds: SavedCustomBuild[],
  payload: SavedBuildsPayload,
): SavedCustomBuild[] {
  switch (payload.action) {
    case "deleteCustomBuild": {
      const newSavedBuilds = savedCustomBuilds.filter(
        (entry) => entry.id !== payload.id,
      );

      return newSavedBuilds;
    }

    case "copyCustomBuild": {
      const indexToCopy = savedCustomBuilds.findIndex(
        (entry) => entry.id === payload.id,
      );

      const entryToCopy = savedCustomBuilds[indexToCopy];

      if (entryToCopy === undefined) {
        return savedCustomBuilds;
      }

      const copied = {...structuredClone(entryToCopy), id: crypto.randomUUID()};

      const newSavedBuilds = savedCustomBuilds.toSpliced(
        indexToCopy,
        0,
        copied,
      );

      return newSavedBuilds;
    }

    case "markCustomBuildAsSolved": {
      const newSavedCustomBuilds = savedCustomBuilds.map((entry) =>
        entry.id === payload.id ? {...entry, hasSolutions: true} : entry,
      );

      return newSavedCustomBuilds;
    }

    default: {
      const unknownAction: never = payload;
      console.warn(
        `unknown action: ${(unknownAction as {action: string}).action}`,
      );
      return savedCustomBuilds;
    }
  }
}
