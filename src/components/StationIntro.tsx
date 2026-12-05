import ControlBar from "./ControlBar";
import {useGameContext} from "./GameContextProvider";
import {stationIntros} from "../logic/stationIntros";
import type {DisplayState} from "./App";

function StationIntro({
  setDisplay,
  audioRef,
}: {
  setDisplay: React.Dispatch<React.SetStateAction<DisplayState>>;
  audioRef: React.RefObject<HTMLAudioElement | null>;
}): React.JSX.Element {
  const {gameState} = useGameContext();

  const stationIntroInfo = stationIntros[gameState.station];

  // shouldn't get hit because I do a check before changing to this display, but check again to satisfy TS
  if (stationIntroInfo == null) {
    throw new Error("called StationIntro with no intro");
  }

  const {introText, art} = stationIntroInfo;

  return (
    <div className="App" id="deep-space-slime">
      <div id="game">
        <ControlBar setDisplay={setDisplay} audioRef={audioRef} />

        <div id="location">{gameState.station}</div>

        <div id="botFace" className={gameState.robotStartMood} />

        {/* Use the message text as the key to force scrolling to top */}
        <div id="message" key={introText}>
          {introText}
        </div>

        <div id="exitButtons">
          <button
            className="textButton"
            onClick={() => {
              setDisplay("game");
            }}
          >
            Enter Station
          </button>
        </div>
        <div className="stationArtWrapper">
          <img
            className={`stationArt ${gameState.station.replace(/\s/g, "")}`}
            src={art}
          />
        </div>
      </div>
    </div>
  );
}

export default StationIntro;
