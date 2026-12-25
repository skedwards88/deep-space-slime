import {
  createContext,
  useContext,
  useReducer,
  useState,
  useEffect,
  useMemo,
} from "react";
import {builderReducer} from "../logic/builderReducer";
import type {ComboPayload} from "../logic/builderReducer";
import {numColumns, numRows} from "../logic/constants";
import {convertPuzzleToPuzzleAndCivilians} from "../logic/convertPuzzleString";
import {
  getFromStorage,
  saveToStorage,
} from "@skedwards88/shared-components/src/logic/safeStorage";
import type {getAllValidPaths} from "../logic/getAllValidPaths";
import {parseSavedCustomBuilds} from "../logic/isValidSavedCustomBuild";
import {builderInit, type BuilderState} from "../logic/builderInit";
import type {PuzzleArray} from "../logic/features";
import {arraysMatchQ} from "@skedwards88/word_logic";

// Declaring a const for an empty array so that a new array isn't created every render, which would retrigger the useMemo hook
const EMPTY_ARRAY: never[] = [];

export type SavedCustomBuild = {
  roomName: string;
  encodedPuzzle: string;
  isValid: boolean;
  hasSolutions: boolean;
  id: string;
};

type BuilderContextType = {
  builderState: BuilderState;
  savedCustomBuilds: SavedCustomBuild[];
  dispatchBuilderState: React.Dispatch<ComboPayload>;
  allBuilderPaths: number[][];
  calculatingBuilderPaths: boolean;
  maxPathsToFind: number;
  customBuildIdToDelete: string | null;
  setCustomBuildIdToDelete: React.Dispatch<React.SetStateAction<string | null>>;
};

const BuilderContext = createContext<BuilderContextType | undefined>(undefined);

export function BuilderContextProvider({
  children,
}: {
  children: React.JSX.Element;
}): React.JSX.Element {
  const presavedCustomBuilds = getFromStorage(
    "deepSpaceSlimeSavedCustomBuilds",
    parseSavedCustomBuilds,
  );

  const [customBuildIdToDelete, setCustomBuildIdToDelete] = useState<
    string | null
  >(null);

  const [{builderState, savedCustomBuilds}, dispatchBuilderState] = useReducer(
    builderReducer,
    undefined,
    () => ({
      builderState: builderInit({}),
      savedCustomBuilds: presavedCustomBuilds ?? [],
    }),
  );

  const maxPathsToFind = 100;

  const [builderPathfinderResult, setBuilderPathfinderResult] = useState<{
    puzzle: PuzzleArray;
    id: string;
    paths: number[][];
  } | null>(null);

  const builderPathfinderResultIsCurrent =
    builderPathfinderResult !== null &&
    builderPathfinderResult.id === builderState.id &&
    arraysMatchQ(
      builderPathfinderResult.puzzle,
      builderState.puzzleWithCivilians,
    );

  const allBuilderPaths =
    builderState.isValid && builderPathfinderResultIsCurrent
      ? builderPathfinderResult.paths
      : EMPTY_ARRAY;

  const calculatingBuilderPaths =
    builderState.isValid && !builderPathfinderResultIsCurrent;

  useEffect(() => {
    if (!builderState.isValid) {
      // eslint-disable-next-line no-console
      console.log("Builder is invalid. Won't calculate builder paths.");
      return;
    }

    // eslint-disable-next-line no-console
    console.log("CALCULATING builder paths");

    // Use a worker instead of async to make sure that this isn't blocking
    const worker = new Worker(
      new URL("./getAllValidPathsWorker", import.meta.url),
    );

    const [puzzleWithoutCivilians, startingCivilians] =
      convertPuzzleToPuzzleAndCivilians(builderState.puzzleWithCivilians);

    worker.postMessage({
      puzzle: puzzleWithoutCivilians,
      startingCivilians,
      numColumns,
      numRows,
      maxPathsToFind,
    });

    worker.onmessage = (
      event: MessageEvent<ReturnType<typeof getAllValidPaths>>,
    ): void => {
      setBuilderPathfinderResult({
        puzzle: builderState.puzzleWithCivilians,
        id: builderState.id,
        paths: event.data,
      });

      dispatchBuilderState({
        action: "markCustomBuildAsSolved",
        id: builderState.id,
      });

      // eslint-disable-next-line no-console
      console.log(
        `DONE CALCULATING builder paths. Found ${String(event.data.length)} paths.`,
      );
    };

    worker.onerror = (event): void => {
      console.error("Builder path worker failed", event);

      setBuilderPathfinderResult({
        puzzle: builderState.puzzleWithCivilians,
        id: builderState.id,
        paths: [],
      });
    };

    return (): void => {
      // eslint-disable-next-line no-console
      console.log("terminating builder path calculation");

      worker.terminate();
    };
  }, [builderState.puzzleWithCivilians, builderState.isValid, builderState.id]);

  useEffect(() => {
    saveToStorage("deepSpaceSlimeSavedCustomBuilds", savedCustomBuilds);
  }, [savedCustomBuilds]);

  const value = useMemo(
    () => ({
      builderState,
      savedCustomBuilds,
      dispatchBuilderState,
      allBuilderPaths,
      calculatingBuilderPaths,
      maxPathsToFind,
      customBuildIdToDelete,
      setCustomBuildIdToDelete,
    }),
    [
      builderState,
      savedCustomBuilds,
      dispatchBuilderState,
      allBuilderPaths,
      calculatingBuilderPaths,
      maxPathsToFind,
      customBuildIdToDelete,
      setCustomBuildIdToDelete,
    ],
  );

  return (
    <BuilderContext.Provider value={value}>{children}</BuilderContext.Provider>
  );
}

export function useBuilderContext(): BuilderContextType {
  const context = useContext(BuilderContext);
  if (context === undefined) {
    throw new Error(
      "useBuilderContext must be used within a BuilderContextProvider",
    );
  }
  return context;
}
