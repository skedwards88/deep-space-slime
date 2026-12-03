import React from "react";
import {convertPuzzleToString} from "../logic/convertPuzzleString";
import {generateSeed} from "../logic/generateSeed";
import type {FeatureValue} from "../logic/features";
import {unlimitedFeatures} from "../logic/features";
import {useBuilderContext} from "./BuilderContextProvider";
import {useGameContext} from "./GameContextProvider";
import Share from "./Share";
import type {BuilderPayload} from "../logic/builderReducer";
import {ROOM_NAME_REGEX} from "../logic/isValidSavedCustomBuild";
import type {DisplayState} from "./App";

function handlePointerDown({
  event,
  index,
  feature,
  dispatchBuilderState,
}: {
  event: React.PointerEvent;
  index: number;
  feature: FeatureValue;
  dispatchBuilderState: React.Dispatch<BuilderPayload>;
}): void {
  // Release pointer capture so that pointer events can fire on other elements
  event.currentTarget.releasePointerCapture(event.pointerId);

  if (event.pointerType === "mouse") {
    dispatchBuilderState({action: "setMouseIsActive", mouseIsActive: true});
    dispatchBuilderState({
      action: "modifyPuzzle",
      isMouse: true,
      index,
      replacedFeature: feature,
    });
  }
}

function handleMouseUp(
  dispatchBuilderState: React.Dispatch<BuilderPayload>,
): void {
  dispatchBuilderState({action: "setMouseIsActive", mouseIsActive: false});
}

function handlePointerEnter({
  event,
  index,
  feature,
  dispatchBuilderState,
}: {
  event: React.PointerEvent;
  index: number;
  feature: FeatureValue;
  dispatchBuilderState: React.Dispatch<BuilderPayload>;
}): void {
  event.preventDefault();
  dispatchBuilderState({
    action: "modifyPuzzle",
    isMouse: event.pointerType === "mouse",
    index,
    replacedFeature: feature,
  });
}

function BuilderSquare({
  feature,
  index,
  dispatchBuilderState,
}: {
  feature: FeatureValue;
  index: number;
  dispatchBuilderState: React.Dispatch<BuilderPayload>;
}): React.JSX.Element {
  let featureClass;
  if (Number.isInteger(Number.parseInt(feature))) {
    featureClass = `numbered number${feature}`;
  } else {
    featureClass = feature;
  }

  return (
    <div
      key={index}
      className={`puzzleSquare ${featureClass}`}
      onPointerDown={(event) => {
        handlePointerDown({event, index, feature, dispatchBuilderState});
      }}
      onMouseUp={() => {
        handleMouseUp(dispatchBuilderState);
      }}
      onPointerEnter={(event) => {
        handlePointerEnter({event, index, feature, dispatchBuilderState});
      }}
    />
  );
}

export default function Builder({
  setDisplay,
}: {
  setDisplay: React.Dispatch<React.SetStateAction<DisplayState>>;
}): React.JSX.Element {
  const {
    builderState,
    dispatchBuilderState,
    calculatingBuilderPaths,
    allBuilderPaths,
  } = useBuilderContext();

  const {dispatchGameState} = useGameContext();

  const featureButtons = [
    ...unlimitedFeatures,
    ...builderState.remainingLimitedFeatures,
  ].map((feature) => {
    let featureClass;
    if (Number.isInteger(Number.parseInt(feature))) {
      featureClass = `numbered number${feature}`;
    } else {
      featureClass = feature;
    }

    return (
      <button
        key={feature}
        className={`builderFeatureButton ${featureClass}${
          feature === builderState.activeFeature ? " active" : ""
        }`}
        onClick={() => {
          dispatchBuilderState({action: "selectFeature", newFeature: feature});
        }}
      />
    );
  });

  const squares = builderState.puzzleWithCivilians.map((feature, index) => (
    <BuilderSquare
      key={`${String(index)}-${feature}`}
      feature={feature}
      index={index}
      dispatchBuilderState={dispatchBuilderState}
    />
  ));

  const [nameError, setNameError] = React.useState<string>("");

  const messageContent = ((): React.ReactNode => {
    if (calculatingBuilderPaths) {
      return (
        <p>
          I&apos;m calculating the solutions... Click the{" "}
          <span id="cancelIcon" className="smallInfoIcon" /> to cancel.
        </p>
      );
    }

    if (builderState.isValid && allBuilderPaths.length === 0) {
      return "I don't think your puzzle has a solution!";
    }

    return builderState.message;
  })();

  const shareButton = ((): React.JSX.Element => {
    if (!builderState.isValid || allBuilderPaths.length === 0) {
      return <button id="shareIcon" className="controlButton" disabled />;
    }

    if ("canShare" in navigator) {
      return (
        <Share
          appName="Deep Space Slime"
          text="I created this custom Deep Space Slime puzzle. Give it a try!"
          url="https://deepspaceslime.com"
          seed={generateSeed(
            builderState.roomName,
            convertPuzzleToString(builderState.puzzleWithCivilians),
          )}
          id="shareIcon"
          className="controlButton"
          buttonText=""
          origin="builder"
        />
      );
    }

    return (
      <button
        id="shareIcon"
        className="controlButton"
        onClick={() => {
          setDisplay("customShare");
        }}
      />
    );
  })();

  return (
    <div
      className="App info"
      id="builder"
      onMouseUp={() => {
        handleMouseUp(dispatchBuilderState);
      }}
    >
      <input
        id="location"
        name="customLocationInput"
        maxLength={15}
        value={builderState.roomName}
        onChange={(event) => {
          if (ROOM_NAME_REGEX.test(event.target.value)) {
            dispatchBuilderState({
              action: "editName",
              roomName: event.target.value,
            });
            setNameError("");
          } else {
            setNameError("Only letters, numbers, and hyphens are allowed");
          }
        }}
      />

      <small id="locationError">{nameError}</small>
      <div id="botFace" className="happy" />

      <div id="message">{messageContent}</div>
      <div id="builderButtons">
        {calculatingBuilderPaths ? (
          <button
            id="cancelIcon"
            className="controlButton"
            onClick={() => {
              dispatchBuilderState({action: "cancelValidation"});
            }}
          />
        ) : (
          <button
            id="validateIcon"
            className="controlButton"
            onClick={() => {
              dispatchBuilderState({action: "validate"});
            }}
          />
        )}
        <button
          id="playIcon"
          className="controlButton"
          disabled={!builderState.isValid || allBuilderPaths.length === 0}
          onClick={() => {
            const encodedPuzzle = convertPuzzleToString(
              builderState.puzzleWithCivilians,
            );
            dispatchGameState({
              action: "playtestCustom",
              customSeed: generateSeed(builderState.roomName, encodedPuzzle),
              customIndex: builderState.customIndex,
            });
            setDisplay("game");
          }}
        />

        {shareButton}

        <button
          id="eyeIcon"
          disabled={!builderState.isValid}
          className="controlButton"
          onClick={() => {
            setDisplay("builderPathfinder");
          }}
        />

        <button
          id="returnIcon"
          className="controlButton"
          onClick={() => {
            setDisplay("builderOverview");
          }}
        />
      </div>

      <div id="puzzle">{squares}</div>

      <div id="builderFeatureButtons">{featureButtons}</div>
    </div>
  );
}
