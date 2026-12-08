import type {ReactNode} from "react";
import {numColumns, numRows, defaultBuilderMessage} from "./constants";
import type {FeatureValue, PuzzleArray} from "./features";
import {features, limitedFeatures} from "./features";

export type BuilderState = {
  puzzleWithCivilians: PuzzleArray;
  roomName: string;
  activeFeature: FeatureValue;
  remainingLimitedFeatures: FeatureValue[];
  message: ReactNode;
  isValid: boolean;
  mouseIsActive: boolean;
  id: string;
};

export function builderInit({
  puzzleWithCivilians,
  roomName = "Unnamed",
  id = crypto.randomUUID(),
}: {
  puzzleWithCivilians?: PuzzleArray;
  roomName?: string;
  id?: string;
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
    id,
    activeFeature: features.basic,
    remainingLimitedFeatures,
    message: defaultBuilderMessage,
    isValid: false,
    mouseIsActive: false,
  };
}
