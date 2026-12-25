import {convertStringToPuzzle} from "../logic/convertPuzzleString";
import {generateSeed} from "../logic/generateSeed";
import type {DisplayState} from "./App";
import {useBuilderContext} from "./BuilderContextProvider";
import {useShareContext} from "./ShareContextProvider";

function BuilderEntry({
  encodedPuzzle,
  roomName,
  isValid,
  hasSolutions,
  id,
  setDisplay,
  isMaxedOut,
}: {
  encodedPuzzle: string;
  roomName: string;
  isValid: boolean;
  hasSolutions: boolean;
  id: string;
  setDisplay: React.Dispatch<React.SetStateAction<DisplayState>>;
  isMaxedOut: boolean;
}): React.JSX.Element {
  const {dispatchBuilderState, setCustomBuildIdToDelete} = useBuilderContext();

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
        disabled={isMaxedOut}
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
              // the custom share component pulls the info from the builder context, so set the puzzle as the currently edited puzzle first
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
            // for validation, open the editor to display the validation info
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
  const {dispatchBuilderState, savedCustomBuilds} = useBuilderContext();

  const isMaxedOut = savedCustomBuilds.length >= 400;

  const entryElements = savedCustomBuilds.map(
    ({roomName, encodedPuzzle, isValid, hasSolutions, id}) => (
      <BuilderEntry
        encodedPuzzle={encodedPuzzle}
        roomName={roomName}
        isValid={isValid}
        hasSolutions={hasSolutions}
        key={id}
        id={id}
        setDisplay={setDisplay}
        isMaxedOut={isMaxedOut}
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
        disabled={isMaxedOut}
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
