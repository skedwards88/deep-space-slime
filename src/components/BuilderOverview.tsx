import type {ComboPayload} from "../logic/builderReducer";
import {convertStringToPuzzle} from "../logic/convertPuzzleString";
import {generateSeed} from "../logic/generateSeed";
import type {DisplayState} from "./App";
import {useBuilderContext} from "./BuilderContextProvider";
import type {SavedCustomBuild} from "./BuilderContextProvider";
import {useShareContext} from "./ShareContextProvider";

function BuilderEntry({
  encodedPuzzle,
  roomName,
  isValid,
  hasSolutions,
  id,
  dispatchBuilderState,
  setDisplay,
  savedCustomBuilds,
  setCustomBuildIdToDelete,
}: {
  encodedPuzzle: string;
  roomName: string;
  isValid: boolean;
  hasSolutions: boolean;
  id: string;
  dispatchBuilderState: React.Dispatch<ComboPayload>;
  setDisplay: React.Dispatch<React.SetStateAction<DisplayState>>;
  savedCustomBuilds: SavedCustomBuild[];
  setCustomBuildIdToDelete: React.Dispatch<React.SetStateAction<string | null>>;
}): React.JSX.Element {
  const {shareAndCapHints} = useShareContext();

  return (
    <div className="builderEntry">
      <div id="customName">{roomName}</div>

      <button
        id="editIcon"
        className="controlButton"
        onClick={() => {
          const puzzleWithCivilians = convertStringToPuzzle(encodedPuzzle);
          dispatchBuilderState({
            action: "editCustom",
            puzzleWithCivilians,
            roomName,
            id,
          });
          setDisplay("builder");
        }}
      />

      <button
        id="copyIcon"
        className="controlButton"
        disabled={savedCustomBuilds.length >= 400}
        onClick={() => {
          dispatchBuilderState({action: "copyCustomBuild", id});
        }}
      />

      {isValid && hasSolutions ? (
        <button
          id="shareIcon"
          className="controlButton"
          onClick={() => {
            const puzzleWithCivilians = convertStringToPuzzle(encodedPuzzle);
            // Share (or if can't share, show link to copy)
            if ("canShare" in navigator) {
              shareAndCapHints({
                appName: "Deep Space Slime",
                text: "I created this custom Deep Space Slime puzzle. Give it a try!",
                url: "https://deepspaceslime.com",
                seed: generateSeed(roomName, encodedPuzzle),
                origin: "builder overview",
              });
            } else {
              dispatchBuilderState({
                action: "editCustom",
                puzzleWithCivilians,
                roomName,
                id,
              });
              setDisplay("customShare");
            }
          }}
        />
      ) : (
        <button
          id="validateIcon"
          className="controlButton"
          onClick={() => {
            const puzzleWithCivilians = convertStringToPuzzle(encodedPuzzle);
            dispatchBuilderState({
              action: "editCustom",
              puzzleWithCivilians,
              roomName,
              id,
            });
            dispatchBuilderState({action: "validate"});
            setDisplay("builder");
          }}
        />
      )}

      <button
        id="trashIcon"
        className="controlButton"
        onClick={() => {
          setCustomBuildIdToDelete(id);
          setDisplay("confirmDelete");
        }}
      />
    </div>
  );
}

export default function BuilderOverview({
  setDisplay,
}: {
  setDisplay: React.Dispatch<React.SetStateAction<DisplayState>>;
}): React.JSX.Element {
  const {dispatchBuilderState, savedCustomBuilds, setCustomBuildIdToDelete} =
    useBuilderContext();

  const entryElements = savedCustomBuilds.map(
    ({roomName, encodedPuzzle, isValid, hasSolutions, id}) => (
      <BuilderEntry
        encodedPuzzle={encodedPuzzle}
        roomName={roomName}
        isValid={isValid}
        hasSolutions={hasSolutions}
        key={id}
        id={id}
        dispatchBuilderState={dispatchBuilderState}
        setDisplay={setDisplay}
        savedCustomBuilds={savedCustomBuilds}
        setCustomBuildIdToDelete={setCustomBuildIdToDelete}
      />
    ),
  );

  return (
    <div className="App info" id="builderOverview">
      <div id="botCommunication">
        <div id="botFace" className="happy" />

        <div id="message">
          Here are all of your custom puzzles. You can create up to 400 custom
          puzzles.
        </div>
      </div>
      <button
        className="textButton"
        disabled={savedCustomBuilds.length >= 400}
        onClick={() => {
          dispatchBuilderState({
            action: "newCustom",
          });
          setDisplay("builder");
        }}
      >
        New custom puzzle
      </button>

      <button
        className="textButton"
        onClick={() => {
          setDisplay("game");
        }}
      >
        Return to game
      </button>

      {entryElements}
    </div>
  );
}
