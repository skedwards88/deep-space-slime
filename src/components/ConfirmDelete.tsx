import {useBuilderContext} from "./BuilderContextProvider";
import type {DisplayState} from "./App";

export default function ConfirmDelete({
  setDisplay,
}: {
  setDisplay: React.Dispatch<React.SetStateAction<DisplayState>>;
}): React.JSX.Element {
  const {
    dispatchBuilderState,
    customBuildIdToDelete,
    setCustomBuildIdToDelete,
  } = useBuilderContext();

  // shouldn't get hit but required for TS
  if (customBuildIdToDelete == null) {
    throw new Error("no index to delete");
  }

  return (
    <div className="App info">
      <p className="infoText">Are you sure you want to delete this puzzle?</p>
      <div>
        <button
          className="textButton"
          onClick={() => {
            dispatchBuilderState({
              action: "deleteCustomBuild",
              id: customBuildIdToDelete,
            });
            setCustomBuildIdToDelete(null);
            setDisplay("builderOverview");
          }}
        >
          Yes
        </button>
        <button
          className="textButton"
          onClick={() => {
            setDisplay("builderOverview");
          }}
        >
          No
        </button>
      </div>
    </div>
  );
}
