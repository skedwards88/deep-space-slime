import React from "react";
import {getFromStorage} from "@skedwards88/shared-components/src/logic/safeStorage";
import {
  isBoolean,
  parseFromGuard,
} from "@skedwards88/shared-components/src/logic/validators";

function handlePlayPause(
  isPlaying: boolean,
  audioRef: React.RefObject<HTMLAudioElement | null>,
  setIsPlaying: React.Dispatch<React.SetStateAction<boolean>>,
): void {
  if (!audioRef.current) {
    return;
  }
  if (isPlaying) {
    audioRef.current.pause();
  } else {
    audioRef.current.play().catch((error: unknown) => {
      console.error("Failed to play audio:", error);
      setIsPlaying(false);
    });
  }

  setIsPlaying(!isPlaying);
}

export default function Audio({
  audioRef,
}: {
  audioRef: React.RefObject<HTMLAudioElement | null>;
}): React.JSX.Element {
  const savedIsPlaying = getFromStorage("deepSpaceSlimeSavedAudio", (input) =>
    parseFromGuard(input, isBoolean),
  );

  const [isPlaying, setIsPlaying] = React.useState<boolean>(
    savedIsPlaying ?? false,
  );

  React.useEffect(() => {
    window.localStorage.setItem(
      "deepSpaceSlimeSavedAudio",
      JSON.stringify(isPlaying),
    );
  }, [isPlaying]);

  React.useEffect(() => {
    if (isPlaying && audioRef.current) {
      audioRef.current.play().catch((error: unknown) => {
        console.warn(
          "Error with auto play, probably because user didn't interact first.",
        );
        console.warn(error);
        setIsPlaying(false);
      });
    }
  }, [isPlaying, audioRef]);

  return (
    <div>
      <button
        className="controlButton"
        id={isPlaying ? "muteIcon" : "unmuteIcon"}
        onClick={() => {
          handlePlayPause(isPlaying, audioRef, setIsPlaying);
        }}
      />
    </div>
  );
}
