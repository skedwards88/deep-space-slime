import {
  createContext,
  useContext,
  useReducer,
  useState,
  useEffect,
} from "react";
import React from "react";
import type {GameState} from "../logic/gameInit";
import {gameInit} from "../logic/gameInit";
import {gameReducer} from "../logic/gameReducer";
import type {GamePayload} from "../logic/gameReducer";
import {parseUrlQuery} from "../logic/parseUrlQuery";
import {numColumns, numRows} from "../logic/constants";
import {useMetadataContext} from "@skedwards88/shared-components/src/components/MetadataContextProvider";
import {sendAnalyticsCF} from "@skedwards88/shared-components/src/logic/sendAnalyticsCF";
import {
  getFromStorage,
  saveToStorage,
} from "@skedwards88/shared-components/src/logic/safeStorage";
import type {getAllValidPaths} from "../logic/getAllValidPaths";
import {isArrayOf} from "@skedwards88/shared-components/src/logic/validators";
import {isPuzzleId} from "../logic/validateSavedState";
import type {PuzzleId} from "../logic/puzzles";

type GamePathCalculationStatusType = "idle" | "calculating" | "done";

type GameContextType = {
  gameState: GameState;
  dispatchGameState: React.Dispatch<GamePayload>;
  completedLevels: PuzzleId[];
  setCompletedLevels: React.Dispatch<React.SetStateAction<PuzzleId[]>>;
  allGamePaths: number[][];
  gamePathCalculationStatus: GamePathCalculationStatusType;
};

const GameContext = createContext<GameContextType | undefined>(undefined);

export function GameContextProvider({
  children,
}: {
  children: React.JSX.Element;
}): React.JSX.Element {
  const {userId, sessionId} = useMetadataContext();

  const customSeed = parseUrlQuery();

  // as const is required to keep typescript from widening true/false to boolean
  const initParameters =
    customSeed != null
      ? {customSeed, isCustom: true as const, useSaved: false as const}
      : {isCustom: false as const};

  const [gameState, dispatchGameState] = useReducer(
    gameReducer,
    initParameters,
    gameInit,
  );

  React.useEffect(() => {
    saveToStorage("deepSpaceSlimeSavedState", gameState);
  }, [gameState]);

  const maxPathsToFind = 100;
  const [allGamePaths, setAllGamePaths] = React.useState<number[][]>([]);
  const [gamePathCalculationStatus, setGamePathCalculationStatus] =
    React.useState<GamePathCalculationStatusType>("idle");

  const onCalculatePaths = React.useEffectEvent(() => {
    console.log("CALCULATING game paths");

    setGamePathCalculationStatus("calculating");

    // Use a worker instead of async to make sure that this isn't blocking
    const worker = new Worker(
      new URL("./getAllValidPathsWorker", import.meta.url),
    );

    worker.postMessage({
      puzzle: gameState.puzzle,
      startingCivilians: gameState.civilianHistory[0],
      numColumns,
      numRows,
      maxPathsToFind,
    });

    worker.onmessage = (
      event: MessageEvent<ReturnType<typeof getAllValidPaths>>,
    ): void => {
      setAllGamePaths(event.data);
      setGamePathCalculationStatus("done");
      console.log(
        `DONE CALCULATING game paths. Found ${String(event.data.length)} paths.`,
      );
    };

    return worker;
  });

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentionally tracking that the worker is starting
    const worker = onCalculatePaths();

    return (): void => {
      console.log("terminating game path calculation");
      setGamePathCalculationStatus("done");
      worker.terminate();
    };
  }, [gameState.puzzle]);

  const savedCompletedLevels = getFromStorage(
    "deepSpaceSlimeSavedCompletedLevels",
    (input) => isArrayOf(input, isPuzzleId, true),
    (input) =>
      Array.isArray(input) ? input.filter((entry) => isPuzzleId(entry)) : input,
  );

  const [completedLevels, setCompletedLevels] = useState<PuzzleId[]>(
    savedCompletedLevels ?? [],
  );

  // Store the previous state so that we can infer which analytics events to send
  const previousCompletedLevelsRef = React.useRef(completedLevels);

  useEffect(() => {
    // Send analytics about any newly completed levels
    const previousCompletedLevels = previousCompletedLevelsRef.current;

    const diffLevels = completedLevels.filter(
      (level) => !previousCompletedLevels.includes(level),
    );

    if (diffLevels.length) {
      const analyticsToLog = diffLevels.map((level) => ({
        eventName: "level_complete",
        eventInfo: {level},
      }));
      sendAnalyticsCF({userId, sessionId, analyticsToLog});
    }

    previousCompletedLevelsRef.current = completedLevels;

    // Save the progress locally
    // Before saving, purge any obsolete levels
    const purgedCompletedLevels = completedLevels.filter((level) =>
      isPuzzleId(level),
    );

    saveToStorage("deepSpaceSlimeSavedCompletedLevels", purgedCompletedLevels);
    // Intentionally excluding sessionId, userId
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [completedLevels]);

  useEffect(() => {
    sendAnalyticsCF({
      userId,
      sessionId,
      analyticsToLog: [
        {
          eventName: "level_started",
          eventInfo: {level: gameState.puzzleID},
        },
      ],
    });
    // Intentionally excluding sessionId, userId
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameState.puzzleID]);

  return (
    <GameContext.Provider
      value={{
        gameState,
        dispatchGameState,
        completedLevels,
        setCompletedLevels,
        allGamePaths,
        gamePathCalculationStatus,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGameContext(): GameContextType {
  const context = useContext(GameContext);
  if (context === undefined) {
    throw new Error("useGameContext must be used within a GameContextProvider");
  }
  return context;
}
