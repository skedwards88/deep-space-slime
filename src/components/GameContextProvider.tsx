import {
  createContext,
  useContext,
  useReducer,
  useState,
  useEffect,
  useMemo,
  useRef,
} from "react";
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
import {isPuzzleId} from "../logic/validateSavedState";
import type {PuzzleId} from "../logic/puzzles";
import type {PuzzleArray} from "../logic/features";
import {arraysMatchQ} from "@skedwards88/word_logic";

// Declaring a const for an empty array so that a new array isn't created every render, which would retrigger the useMemo hook
const EMPTY_ARRAY: never[] = [];

type GameContextType = {
  gameState: GameState;
  dispatchGameState: React.Dispatch<GamePayload>;
  completedLevels: PuzzleId[];
  setCompletedLevels: React.Dispatch<React.SetStateAction<PuzzleId[]>>;
  allGamePaths: number[][];
  calculatingGamePaths: boolean;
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
      : {isCustom: false as const, useSaved: true as const};

  const [gameState, dispatchGameState] = useReducer(
    gameReducer,
    initParameters,
    gameInit,
  );

  useEffect(() => {
    saveToStorage("deepSpaceSlimeSavedState", gameState);
  }, [gameState]);

  const maxPathsToFind = 100;

  const startingCivilians = gameState.civilianHistory[0] ?? EMPTY_ARRAY;

  const [gamePathfinderResult, setGamePathfinderResult] = useState<{
    puzzle: PuzzleArray;
    startingCivilians: number[];
    id: string;
    paths: number[][];
  } | null>(null);

  const calculatingGamePaths =
    gamePathfinderResult?.id !== gameState.puzzleID ||
    !arraysMatchQ(gamePathfinderResult.puzzle, gameState.puzzle) ||
    !arraysMatchQ(gamePathfinderResult.startingCivilians, startingCivilians);

  const allGamePaths = calculatingGamePaths
    ? EMPTY_ARRAY
    : gamePathfinderResult.paths;

  useEffect(() => {
    // eslint-disable-next-line no-console
    console.log("CALCULATING game paths");

    // Use a worker instead of async to make sure that this isn't blocking
    const worker = new Worker(
      new URL("./getAllValidPathsWorker", import.meta.url),
    );

    worker.postMessage({
      puzzle: gameState.puzzle,
      startingCivilians,
      numColumns,
      numRows,
      maxPathsToFind,
    });

    worker.onmessage = (
      event: MessageEvent<ReturnType<typeof getAllValidPaths>>,
    ): void => {
      setGamePathfinderResult({
        puzzle: gameState.puzzle,
        startingCivilians,
        id: gameState.puzzleID,
        paths: event.data,
      });

      // eslint-disable-next-line no-console
      console.log(
        `DONE CALCULATING game paths. Found ${String(event.data.length)} paths.`,
      );
    };

    worker.onerror = (event): void => {
      console.error("Game path worker failed", event);

      setGamePathfinderResult({
        puzzle: gameState.puzzle,
        startingCivilians,
        id: gameState.puzzleID,
        paths: [],
      });
    };

    return (): void => {
      // eslint-disable-next-line no-console
      console.log("terminating game path calculation");

      worker.terminate();
    };
  }, [startingCivilians, gameState.puzzle, gameState.puzzleID]);

  const savedCompletedLevels = getFromStorage(
    "deepSpaceSlimeSavedCompletedLevels",
    (input): PuzzleId[] | undefined =>
      Array.isArray(input)
        ? input.filter((entry) => isPuzzleId(entry))
        : undefined,
  );

  const [completedLevels, setCompletedLevels] = useState<PuzzleId[]>(
    savedCompletedLevels ?? [],
  );

  // Store the previous state so that we can infer which analytics events to send
  const previousCompletedLevelsRef = useRef(completedLevels);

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

  const value = useMemo(
    () => ({
      gameState,
      dispatchGameState,
      completedLevels,
      setCompletedLevels,
      allGamePaths,
      calculatingGamePaths,
    }),
    [
      gameState,
      dispatchGameState,
      completedLevels,
      setCompletedLevels,
      allGamePaths,
      calculatingGamePaths,
    ],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGameContext(): GameContextType {
  const context = useContext(GameContext);
  if (context === undefined) {
    throw new Error("useGameContext must be used within a GameContextProvider");
  }
  return context;
}
