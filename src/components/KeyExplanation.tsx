import type {DisplayState} from "../Types";

export default function KeyExplanation({
  setDisplay,
}: {
  setDisplay: React.Dispatch<React.SetStateAction<DisplayState>>;
}): React.JSX.Element {
  return (
    <div className="App info">
      <div className="infoText">
        <span id="keyIcon" className="infoIcon" />
        <p>
          A <span id="keyIcon" className="smallInfoIcon" /> lets you enter a{" "}
          <span id="doorIcon" className="smallInfoIcon" /> space.
        </p>
        <p>Remember, the green glowing squares show you valid moves.</p>
        <p>
          When you travel to a <span id="doorIcon" className="smallInfoIcon" />,
          the <span id="keyIcon" className="smallInfoIcon" /> is automatically
          removed from your inventory.
        </p>
      </div>
      <button
        className="textButton"
        onClick={() => {
          setDisplay("game");
        }}
      >
        Close
      </button>
    </div>
  );
}
