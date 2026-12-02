import type {DisplayState} from "../Types";

export default function BlasterExplanation({
  setDisplay,
}: {
  setDisplay: React.Dispatch<React.SetStateAction<DisplayState>>;
}): React.JSX.Element {
  return (
    <div className="App info">
      <div className="infoText">
        <span id="blasterIcon" className="infoIcon" />
        <p>
          If you have a <span id="blasterIcon" className="smallInfoIcon" /> in
          your inventory, you can jump straight across the slime trail to a
          slime-free space.
        </p>
        <p>Remember, the green glowing squares show you valid moves.</p>
        <p>
          When you jump across the slime trail, the{" "}
          <span id="blasterIcon" className="smallInfoIcon" /> is automatically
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
