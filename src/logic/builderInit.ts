import type {ReactNode} from "react";
import {numColumns, numRows, defaultBuilderMessage} from "./constants";
import type {FeatureValue, PuzzleArray} from "./features";
import {features, limitedFeatures} from "./features";

export type BuilderState = {
  puzzleWithCivilians: PuzzleArray;
  roomName: string;
  customIndex: number;
  activeFeature: FeatureValue;
  remainingLimitedFeatures: FeatureValue[];
  message: ReactNode;
  isValid: boolean;
  mouseIsActive: boolean;
};

export function builderInit({
  puzzleWithCivilians,
  roomName = "Unnamed",
  customIndex,
}: {
  puzzleWithCivilians?: PuzzleArray;
  roomName?: string;
  customIndex: number;
}): BuilderState {
  const startingPuzzle =
    puzzleWithCivilians ??
    Array.from({length: numColumns * numRows}, () => features.outer);

  const remainingLimitedFeatures = limitedFeatures.filter(
    (feature) => !startingPuzzle.includes(feature),
  );

  return {
    puzzleWithCivilians: startingPuzzle,
    roomName,
    customIndex,
    activeFeature: features.basic,
    remainingLimitedFeatures,
    message: defaultBuilderMessage,
    isValid: false,
    mouseIsActive: false,
  };
}
