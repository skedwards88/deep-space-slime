import {useGameContext} from "./GameContextProvider";
import type {PuzzleId} from "../logic/puzzles";
import {puzzles} from "../logic/puzzles";
import {firstPuzzleId, mapTypes} from "../logic/puzzles";
import type {DisplayState} from "./App";

function getNumberOfCampaignLevels(): number {
  let reachedEndOfCampaign = false;
  let currentPuzzle: PuzzleId | undefined = firstPuzzleId;
  let totalPuzzleCount = 0;

  while (!reachedEndOfCampaign && currentPuzzle != null) {
    // nextPuzzle is only undefined for the very last bonus puzzle but still need to guard against it
    totalPuzzleCount++;
    currentPuzzle = puzzles[currentPuzzle].nextPuzzle;
    reachedEndOfCampaign =
      currentPuzzle == null ||
      puzzles[currentPuzzle].type !== mapTypes.campaign;
  }

  return totalPuzzleCount;
}

export default function BuilderLocked({
  setDisplay,
}: {
  setDisplay: React.Dispatch<React.SetStateAction<DisplayState>>;
}): React.JSX.Element {
  const {completedLevels} = useGameContext();

  const completedPuzzleCount = completedLevels.length;
  const totalPuzzleCount = getNumberOfCampaignLevels();
  const percentComplete = Math.round(
    (completedPuzzleCount / totalPuzzleCount) * 100,
  );

  return (
    <div className="App info">
      <p className="infoText">
        Complete the campaign to build your own puzzles to share with friends!
        <br />
        <br />
        {percentComplete}% complete
      </p>
      <div id="custom-message-buttons">
        <button
          className="textButton"
          onClick={() => {
            setDisplay("game");
          }}
        >
          Ok
        </button>
      </div>
    </div>
  );
}
