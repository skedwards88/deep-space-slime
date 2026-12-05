import React from "react";
import type {ReactNode} from "react";
import ControlBar from "./ControlBar";
import type {PuzzleId, RobotMood} from "../logic/puzzles";
import {mapTypes, puzzles} from "../logic/puzzles";
import {getSlimeDirections} from "../logic/getSlimeDirection";
import type {AllDirections} from "../logic/getSlimeDirection";
import {generateSeed} from "../logic/generateSeed";
import {
  convertPuzzleAndCiviliansToPuzzle,
  convertPuzzleAndCiviliansToString,
} from "../logic/convertPuzzleString";
import {
  numColumns,
  numRows,
  customStartingText,
  customRobotMood,
} from "../logic/constants";
import type {FeatureValue, PuzzleArray} from "../logic/features";
import {features} from "../logic/features";
import Share from "./Share";
import {useGameContext} from "./GameContextProvider";
import {useBuilderContext} from "./BuilderContextProvider";
import {useShareContext} from "./ShareContextProvider";
import {getReasonForMoveInvalidity} from "../logic/getReasonForMoveInvalidity";
import {getHint} from "../logic/getHint";
import {arraysMatchQ} from "@skedwards88/word_logic";
import {exitUnlockedQ} from "../logic/exitUnlockedQ";
import {stationIntros} from "../logic/stationIntros";
import {sendAnalyticsCF} from "@skedwards88/shared-components/src/logic/sendAnalyticsCF";
import {useMetadataContext} from "@skedwards88/shared-components/src/components/MetadataContextProvider";
import type {GamePayload} from "../logic/gameReducer";
import type {BuilderPayload} from "../logic/builderReducer";
import type {GameState} from "../logic/gameInit";
import type {DisplayState} from "./App";

function isAtEndOfCampaign(puzzleID: PuzzleId): boolean {
  const nextPuzzleID = puzzles[puzzleID].nextPuzzle;

  const currentPuzzleIsCampaign = puzzles[puzzleID].type === mapTypes.campaign;

  const nextPuzzleIsCampaign =
    nextPuzzleID != null &&
    currentPuzzleIsCampaign &&
    puzzles[nextPuzzleID].type === mapTypes.campaign;

  const isAtEndOfCampaign = currentPuzzleIsCampaign && !nextPuzzleIsCampaign;

  return isAtEndOfCampaign;
}

function handleMovement({
  validNext,
  index,
  gameState,
  setMessageOverride,
  setRobotMoodOverride,
  setHintWaitIsOver,
  setHintIndex,
  setErrorIndex,
  completedLevels,
  setCompletedLevels,
  dispatchGameState,
  setDisplay,
}: {
  validNext: boolean;
  index: number;
  gameState: GameState;
  setMessageOverride: React.Dispatch<React.SetStateAction<ReactNode>>;
  setRobotMoodOverride: React.Dispatch<React.SetStateAction<RobotMood | null>>;
  setHintWaitIsOver: React.Dispatch<React.SetStateAction<boolean>>;
  setHintIndex: React.Dispatch<React.SetStateAction<number | null>>;
  setErrorIndex: React.Dispatch<React.SetStateAction<number | null>>;
  completedLevels: PuzzleId[];
  setCompletedLevels: React.Dispatch<React.SetStateAction<PuzzleId[]>>;
  dispatchGameState: React.Dispatch<GamePayload>;
  setDisplay: React.Dispatch<React.SetStateAction<DisplayState>>;
}): void {
  if (validNext) {
    const isMovingToExit =
      gameState.puzzle[index] === features.exit ||
      gameState.puzzle[index] === features.ship;

    if (isMovingToExit && gameState.puzzleID !== "custom") {
      const newCompletedLevels = [...completedLevels];
      newCompletedLevels.push(gameState.puzzleID);
      setCompletedLevels(newCompletedLevels);
    }

    if (isMovingToExit) {
      setMessageOverride(gameState.winText);
    } else {
      setMessageOverride(null);
    }

    if (isMovingToExit) {
      setRobotMoodOverride(gameState.robotEndMood);
    } else {
      setRobotMoodOverride(null);
    }

    dispatchGameState({
      action: "modifyPath",
      index,
    });

    setErrorIndex(null);

    if (
      isMovingToExit &&
      !gameState.isCustom &&
      gameState.puzzleID !== "custom" && // this is redundant with the isCustom check but it feels safer than type casting
      isAtEndOfCampaign(gameState.puzzleID)
    ) {
      setDisplay("campaignOver");
    }
  } else {
    const currentIndex = gameState.path.at(-1);

    // should never get hit but required for TS
    if (currentIndex == null) {
      throw new Error("path empty");
    }

    const isCurrentlyAtExit =
      gameState.puzzle[currentIndex] === features.exit ||
      gameState.puzzle[currentIndex] === features.ship;

    if (!isCurrentlyAtExit) {
      const errorMessage = getReasonForMoveInvalidity({
        index,
        currentGameState: gameState,
      });
      setMessageOverride(errorMessage);
      setRobotMoodOverride("error-sinister");
      setErrorIndex(index);
    }
  }

  setHintWaitIsOver(false);
  setHintIndex(null);
}

function handlePointerDown({
  event,
  index,
  dispatchGameState,
  confirmReset,
  setDisplay,
  validNext,
  gameState,
  setMessageOverride,
  setRobotMoodOverride,
  setHintWaitIsOver,
  setHintIndex,
  setErrorIndex,
  completedLevels,
  setCompletedLevels,
}: {
  event: React.PointerEvent;
  index: number;
  dispatchGameState: React.Dispatch<GamePayload>;
  confirmReset: boolean;
  setDisplay: React.Dispatch<React.SetStateAction<DisplayState>>;
  validNext: boolean;
  gameState: GameState;
  setMessageOverride: React.Dispatch<React.SetStateAction<ReactNode>>;
  setRobotMoodOverride: React.Dispatch<React.SetStateAction<RobotMood | null>>;
  setHintWaitIsOver: React.Dispatch<React.SetStateAction<boolean>>;
  setHintIndex: React.Dispatch<React.SetStateAction<number | null>>;
  setErrorIndex: React.Dispatch<React.SetStateAction<number | null>>;
  completedLevels: PuzzleId[];
  setCompletedLevels: React.Dispatch<React.SetStateAction<PuzzleId[]>>;
}): void {
  // Release pointer capture so that pointer events can fire on other elements
  event.currentTarget.releasePointerCapture(event.pointerId);

  if (event.pointerType === "mouse") {
    if (confirmReset) {
      dispatchGameState({action: "setMouseIsActive", mouseIsActive: false});
      setDisplay("confirmReset");
    } else {
      dispatchGameState({action: "setMouseIsActive", mouseIsActive: true});
      handleMovement({
        validNext,
        index,
        gameState,
        setMessageOverride,
        setRobotMoodOverride,
        setHintWaitIsOver,
        setHintIndex,
        setErrorIndex,
        completedLevels,
        setCompletedLevels,
        dispatchGameState,
        setDisplay,
      });
    }
  }
}

function handleMouseUp(dispatchGameState: React.Dispatch<GamePayload>): void {
  dispatchGameState({action: "setMouseIsActive", mouseIsActive: false});
}

function handlePointerEnter({
  event,
  index,
  dispatchGameState,
  confirmReset,
  setDisplay,
  mouseIsActive,
  validNext,
  gameState,
  setMessageOverride,
  setRobotMoodOverride,
  setHintWaitIsOver,
  setHintIndex,
  setErrorIndex,
  completedLevels,
  setCompletedLevels,
}: {
  event: React.PointerEvent;
  index: number;
  dispatchGameState: React.Dispatch<GamePayload>;
  confirmReset: boolean;
  setDisplay: React.Dispatch<React.SetStateAction<DisplayState>>;
  mouseIsActive: boolean;
  validNext: boolean;
  gameState: GameState;
  setMessageOverride: React.Dispatch<React.SetStateAction<ReactNode>>;
  setRobotMoodOverride: React.Dispatch<React.SetStateAction<RobotMood | null>>;
  setHintWaitIsOver: React.Dispatch<React.SetStateAction<boolean>>;
  setHintIndex: React.Dispatch<React.SetStateAction<number | null>>;
  setErrorIndex: React.Dispatch<React.SetStateAction<number | null>>;
  completedLevels: PuzzleId[];
  setCompletedLevels: React.Dispatch<React.SetStateAction<PuzzleId[]>>;
}): void {
  event.preventDefault();
  // Return early if this was triggered by the mouse entering but the mouse is not depressed
  if (event.pointerType === "mouse" && !mouseIsActive) {
    return;
  }

  if (confirmReset) {
    if (event.pointerType === "mouse") {
      dispatchGameState({action: "setMouseIsActive", mouseIsActive: false});
    }
    setDisplay("confirmReset");
  } else {
    handleMovement({
      validNext,
      index,
      gameState,
      setMessageOverride,
      setRobotMoodOverride,
      setHintWaitIsOver,
      setHintIndex,
      setErrorIndex,
      completedLevels,
      setCompletedLevels,
      dispatchGameState,
      setDisplay,
    });
  }
}

function PuzzleSquare({
  feature,
  index,
  exitUnlocked,
  current,
  visited,
  direction,
  setDisplay,
  setHintWaitIsOver,
  setMessageOverride,
  setRobotMoodOverride,
  setHintIndex,
  setErrorIndex,
  hintIndex,
  errorIndex,
  hasCivilian,
  isInPortal,
  nextNumber,
}: {
  feature: FeatureValue;
  index: number;
  exitUnlocked: boolean;
  current: boolean;
  visited: boolean;
  direction: AllDirections;
  setDisplay: React.Dispatch<React.SetStateAction<DisplayState>>;
  setHintWaitIsOver: React.Dispatch<React.SetStateAction<boolean>>;
  setMessageOverride: React.Dispatch<React.SetStateAction<ReactNode>>;
  setRobotMoodOverride: React.Dispatch<React.SetStateAction<RobotMood | null>>;
  setHintIndex: React.Dispatch<React.SetStateAction<number | null>>;
  setErrorIndex: React.Dispatch<React.SetStateAction<number | null>>;
  hintIndex: number | null;
  errorIndex: number | null;
  hasCivilian: boolean;
  isInPortal: boolean;
  nextNumber: number;
}): React.JSX.Element {
  const {gameState, dispatchGameState, completedLevels, setCompletedLevels} =
    useGameContext();

  const {mouseIsActive, path, validNextIndexes} = gameState;

  const validNext = validNextIndexes.includes(index);

  let featureClass: string;

  if (feature === features.exit) {
    featureClass = exitUnlocked ? "exit-opened" : "exit-closed";
  } else if (Number.isInteger(Number.parseInt(feature))) {
    featureClass = `numbered number${feature}`;
    if (nextNumber === Number.parseInt(feature)) {
      featureClass += " nextNumber";
    }
  } else if (isInPortal && feature === features.portal) {
    featureClass = `portalSpin ${feature}`;
  } else {
    featureClass = feature;
  }

  return (
    <div
      key={index}
      className={`puzzleSquare ${featureClass} ${current ? "person" : ""} ${
        visited ? "visited" : ""
      } ${direction ?? ""} ${validNext ? "validNext" : ""} ${
        index === hintIndex ? "hint" : ""
      }${index === errorIndex ? "error" : ""} ${hasCivilian ? "civilian" : ""}`}
      {...(feature !== features.outer && {
        onPointerDown: (event): void => {
          handlePointerDown({
            event,
            index,
            dispatchGameState,
            confirmReset: feature === features.start && path.length > 2,
            setDisplay,
            validNext,
            gameState,
            setMessageOverride,
            setRobotMoodOverride,
            setHintWaitIsOver,
            setHintIndex,
            setErrorIndex,
            completedLevels,
            setCompletedLevels,
          });
        },
      })}
      onMouseUp={() => {
        handleMouseUp(dispatchGameState);
      }}
      {...(!current &&
        feature !== features.outer && {
          onPointerEnter: (event): void => {
            handlePointerEnter({
              event,
              index,
              dispatchGameState,
              confirmReset: feature === features.start && path.length > 2,
              setDisplay,
              mouseIsActive,
              validNext,
              gameState,
              setMessageOverride,
              setRobotMoodOverride,
              setHintWaitIsOver,
              setHintIndex,
              setErrorIndex,
              completedLevels,
              setCompletedLevels,
            });
          },
        })}
    />
  );
}

function NonCustomPuzzleSolvedButtons({
  puzzleID,
  dispatchGameState,
  setHintWaitIsOver,
  setMessageOverride,
  setRobotMoodOverride,
  setDisplay,
}: {
  puzzleID: PuzzleId;
  dispatchGameState: React.Dispatch<GamePayload>;
  setHintWaitIsOver: React.Dispatch<React.SetStateAction<boolean>>;
  setMessageOverride: React.Dispatch<React.SetStateAction<ReactNode>>;
  setRobotMoodOverride: React.Dispatch<React.SetStateAction<RobotMood | null>>;
  setDisplay: React.Dispatch<React.SetStateAction<DisplayState>>;
}): React.JSX.Element {
  const nextPuzzleID = puzzles[puzzleID].nextPuzzle;

  let nextLevelButton;
  // If this was the last puzzle in a bonus station,
  // or the last puzzle ever,
  // return to map
  if (
    nextPuzzleID == null ||
    (puzzles[puzzleID].type === mapTypes.bonus &&
      puzzles[nextPuzzleID].station !== puzzles[puzzleID].station)
  ) {
    nextLevelButton = (
      <button
        className="textButton"
        onClick={() => {
          setDisplay("map");
        }}
      >
        Return to map
      </button>
    );
  } else {
    // Otherwise go to the next level
    const isEnteringNewCampaignStation =
      puzzles[puzzleID].type === mapTypes.campaign &&
      puzzles[nextPuzzleID].type === mapTypes.campaign &&
      puzzles[nextPuzzleID].station !== puzzles[puzzleID].station;

    const isEnteringFirstBonusStation =
      puzzles[puzzleID].type === mapTypes.campaign &&
      puzzles[nextPuzzleID].type === mapTypes.bonus;

    const buttonText = ((): string => {
      if (isEnteringNewCampaignStation) {
        return "Next Station";
      }

      if (isEnteringFirstBonusStation) {
        return "First Bonus Level";
      }

      return "Next Level";
    })();

    nextLevelButton = (
      <button
        className="textButton"
        onClick={() => {
          setHintWaitIsOver(false);
          setMessageOverride(null);
          setRobotMoodOverride(null);
          dispatchGameState({action: "newGame", puzzleID: nextPuzzleID});
          if (
            isEnteringNewCampaignStation &&
            stationIntros[puzzles[nextPuzzleID].station]
          ) {
            setDisplay("stationIntro");
          }
        }}
      >
        {buttonText}
      </button>
    );
  }

  return <div id="exitButtons">{nextLevelButton}</div>;
}

function CustomPuzzleSolvedButtons({
  puzzle,
  startingCivilians,
  setDisplay,
  roomName,
  dispatchBuilderState,
  customIndex,
}: {
  puzzle: PuzzleArray;
  startingCivilians: number[];
  setDisplay: React.Dispatch<React.SetStateAction<DisplayState>>;
  roomName: string;
  dispatchBuilderState: React.Dispatch<BuilderPayload>;
  customIndex: number;
}): React.JSX.Element {
  const returnToMapButton = (
    <button
      className="textButton"
      onClick={() => {
        setDisplay("map");
      }}
    >
      Return to map
    </button>
  );

  const editButton = (
    <button
      className="textButton"
      onClick={() => {
        dispatchBuilderState({
          action: "editCustom",
          puzzleWithCivilians: convertPuzzleAndCiviliansToPuzzle(
            puzzle,
            startingCivilians,
          ),
          roomName,
          customIndex,
        });
        setDisplay("builder");
      }}
    >
      Edit
    </button>
  );

  const shareButton = (
    <Share
      appName="Deep Space Slime"
      text="Check out this custom Deep Space Slime puzzle!"
      url="https://deepspaceslime.com"
      seed={generateSeed(
        roomName,
        convertPuzzleAndCiviliansToString(puzzle, startingCivilians),
      )}
      className="textButton"
      buttonText="Share"
      origin="custom won"
    />
  );

  return (
    <div id="exitButtons">
      {shareButton}
      {editButton}
      {returnToMapButton}
    </div>
  );
}

function Game({
  setDisplay,
  audioRef,
}: {
  setDisplay: React.Dispatch<React.SetStateAction<DisplayState>>;
  audioRef: React.RefObject<HTMLAudioElement | null>;
}): React.JSX.Element {
  const {
    gameState,
    dispatchGameState,
    allGamePaths,
    gamePathCalculationStatus,
  } = useGameContext();

  const {hintsRemaining, setHintsRemaining} = useShareContext();

  const {savedCustomBuilds, dispatchBuilderState} = useBuilderContext();

  const {userId, sessionId} = useMetadataContext();

  const path = gameState.path;

  const lastIndexInPath = path.at(-1);

  // should never get hit but required for TS
  if (lastIndexInPath == null) {
    throw new Error("path empty");
  }

  const currentCivilians = gameState.civilianHistory.at(-1) ?? [];

  const exitUnlocked = exitUnlockedQ({
    numberCount: gameState.numberCount,
    maxNumber: gameState.maxNumber,
    currentCivilians,
    puzzle: gameState.puzzle,
    powerCount: gameState.powerCount,
  });

  const [messageOverride, setMessageOverride] = React.useState<ReactNode>(
    gameState.puzzle[lastIndexInPath] === features.exit ||
      gameState.puzzle[lastIndexInPath] === features.ship
      ? gameState.winText
      : null,
  );

  React.useEffect(() => {
    if (!gameState.isCustom) return;

    switch (gamePathCalculationStatus) {
      case "idle":
        dispatchGameState({
          action: "updateStartingTextAndMood",
          startingText: customStartingText,
          robotStartMood: customRobotMood,
        });
        break;

      case "calculating":
        dispatchGameState({
          action: "updateStartingTextAndMood",
          startingText: `I'm calculating solutions... \n\n${customStartingText}`,
          robotStartMood: customRobotMood,
        });
        break;

      case "done":
        if (allGamePaths.length === 0) {
          dispatchGameState({
            action: "updateStartingTextAndMood",
            startingText: `WARNING: I don't think there is a solution to this custom puzzle. \n\n${customStartingText}`,
            robotStartMood: "sinister",
          });
        } else if (allGamePaths.length > 0) {
          dispatchGameState({
            action: "updateStartingTextAndMood",
            startingText: customStartingText,
            robotStartMood: customRobotMood,
          });
        }
        break;

      default:
        break;
    }
  }, [
    allGamePaths.length,
    dispatchGameState,
    gamePathCalculationStatus,
    gameState.isCustom,
    gameState.startingText,
    gameState.robotStartMood,
  ]);

  const [robotMoodOverride, setRobotMoodOverride] =
    React.useState<RobotMood | null>(
      gameState.puzzle[lastIndexInPath] === features.exit ||
        gameState.puzzle[lastIndexInPath] === features.ship
        ? gameState.robotEndMood
        : null,
    );

  const [hintWaitIsOver, setHintWaitIsOver] = React.useState<boolean>(false);
  const hintWaitTime = 6; // seconds

  const [hintIndex, setHintIndex] = React.useState<number | null>(null);
  const [errorIndex, setErrorIndex] = React.useState<number | null>(null);

  const directions = getSlimeDirections({
    path,
    puzzle: gameState.puzzle,
    numColumns,
    numRows,
  });

  const isInPortal = gameState.puzzle[lastIndexInPath] === features.portal;

  const squares = gameState.puzzle.map((feature, index) => (
    <PuzzleSquare
      key={`${String(index)}-${feature}`}
      feature={feature}
      index={index}
      visited={path.includes(index) && lastIndexInPath !== index}
      current={lastIndexInPath === index}
      exitUnlocked={exitUnlocked}
      direction={directions[index] ?? null} // the null coercion for the undefined case shouldn't get hit but is required for TS
      setDisplay={setDisplay}
      setHintWaitIsOver={setHintWaitIsOver}
      setMessageOverride={setMessageOverride}
      setRobotMoodOverride={setRobotMoodOverride}
      setHintIndex={setHintIndex}
      setErrorIndex={setErrorIndex}
      hintIndex={hintIndex}
      errorIndex={errorIndex}
      hasCivilian={currentCivilians.includes(index)}
      isInPortal={isInPortal}
      nextNumber={gameState.numberCount + 1}
    />
  ));

  const powers = Array.from({length: gameState.powerCount}, (_, index) => (
    <button
      key={index}
      className="feature power"
      onClick={() => {
        setDisplay("powerExplanation");
      }}
    />
  ));

  const keys = Array.from({length: gameState.keyCount}, (_, index) => (
    <button
      key={index}
      className="feature key"
      onClick={() => {
        setDisplay("keyExplanation");
      }}
    />
  ));

  const blasters = Array.from({length: gameState.blasterCount}, (_, index) => (
    <button
      key={index}
      className="feature blaster"
      onClick={() => {
        setDisplay("blasterExplanation");
      }}
    />
  ));

  const isAtExit =
    gameState.puzzle[lastIndexInPath] === features.exit ||
    gameState.puzzle[lastIndexInPath] === features.ship;

  const isAtStart = gameState.puzzle[lastIndexInPath] === features.start;

  // Change setHintWaitIsOver to true if the path is unchanged for some time
  React.useEffect(() => {
    let timeout: NodeJS.Timeout;
    if (
      gamePathCalculationStatus === "done" &&
      allGamePaths.length > 0 &&
      gameState.robotStartMood !== "gloating" &&
      !hintWaitIsOver &&
      !isAtExit &&
      ("canShare" in navigator || hintsRemaining)
    ) {
      timeout = setTimeout(
        () => {
          setHintWaitIsOver(true);
          const hintMessage =
            gameState.robotStartMood === "sinister"
              ? "Argh. My programming compels me to help you. Tap me to get a hint."
              : "Tap me to get a hint!";
          // <br> elements to get the spacing to work when starting text is <p>
          setMessageOverride(
            <>
              {hintMessage}
              <br />
              <br />
              {gameState.startingText}
            </>,
          );
          setRobotMoodOverride(null);
        },
        isAtStart ? hintWaitTime * 1000 * 2 : hintWaitTime * 1000,
      );
    }
    return (): void => {
      clearTimeout(timeout);
    };
  }, [
    gameState.path,
    allGamePaths,
    hintWaitIsOver,
    isAtExit,
    isAtStart,
    hintsRemaining,
    gameState.robotStartMood,
    gamePathCalculationStatus,
    gameState.startingText,
  ]);

  const isTimeToShowAHint =
    gameState.robotStartMood !== "gloating" &&
    allGamePaths.length > 0 &&
    hintWaitIsOver &&
    gamePathCalculationStatus === "done" &&
    !isAtExit &&
    hintIndex === null;

  const messageRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    messageRef.current?.scrollTo({top: 0});
  }, [messageOverride, gameState.startingText]);

  const featuresSolvedBar = ((): React.JSX.Element => {
    if (gameState.isCustom && (isAtExit || isAtStart)) {
      return (
        <CustomPuzzleSolvedButtons
          puzzle={gameState.puzzle}
          startingCivilians={gameState.civilianHistory[0] ?? []}
          setDisplay={setDisplay}
          roomName={gameState.roomName}
          dispatchBuilderState={dispatchBuilderState}
          customIndex={gameState.customIndex ?? savedCustomBuilds.length}
        />
      );
    }

    if (isAtExit && gameState.puzzleID !== "custom") {
      // this is redundant with the isCustom check but it feels safer than type casting
      return (
        <NonCustomPuzzleSolvedButtons
          puzzleID={gameState.puzzleID}
          dispatchGameState={dispatchGameState}
          setHintWaitIsOver={setHintWaitIsOver}
          setMessageOverride={setMessageOverride}
          setRobotMoodOverride={setRobotMoodOverride}
          setDisplay={setDisplay}
        />
      );
    }

    return (
      <div id="acquiredFeatures">
        {powers}
        {keys}
        {blasters}
      </div>
    );
  })();

  return (
    <div
      id="game"
      onMouseUp={() => {
        handleMouseUp(dispatchGameState);
      }}
    >
      <ControlBar setDisplay={setDisplay} audioRef={audioRef} />

      <div id="location">{`${gameState.station}: ${gameState.roomName}`}</div>

      <div
        id="botFace"
        className={`${robotMoodOverride ?? gameState.robotStartMood}${
          isTimeToShowAHint ? " idea" : ""
        }`}
        onClick={
          isTimeToShowAHint && hintsRemaining
            ? (): void => {
                const [newPath, hint] = getHint(path, allGamePaths);
                setHintIndex(hint);
                setErrorIndex(null);
                if (!arraysMatchQ(newPath, path)) {
                  dispatchGameState({action: "overwritePath", newPath});
                }
                setMessageOverride("I think you should go here.");
                setRobotMoodOverride("happy");
                setHintsRemaining(hintsRemaining - 1);
                sendAnalyticsCF({
                  userId,
                  sessionId,
                  analyticsToLog: [
                    {eventName: "hint", eventInfo: {level: gameState.puzzleID}},
                  ],
                });
              }
            : undefined
        }
      />

      {isTimeToShowAHint && !hintsRemaining && "canShare" in navigator ? (
        <div id="message">
          {"Share with a new person to get 5 more hints!\n"}
          <Share
            appName="Deep Space Slime"
            text={`Check out this maze puzzle game! I made it to the ${gameState.roomName} room in the ${gameState.station} station.`}
            url="https://deepspaceslime.com"
            buttonText="Share"
            id="sharePrompt"
            className="textButton"
            origin="hints"
          />
          {
            "\n(We don't track who you share with, but we hope you help us spread the game like slime across the galaxy.)"
          }
        </div>
      ) : (
        // Use the ref to force the text to scroll back to the top upon rerender
        <div id="message" ref={messageRef}>
          {messageOverride ?? gameState.startingText}
        </div>
      )}

      {featuresSolvedBar}

      <div id="puzzle">{squares}</div>
    </div>
  );
}

export default Game;
