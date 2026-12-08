import Share from "./Share";
import packageJson from "../../package.json";
import type {DisplayState} from "./App";
import {sendAnalyticsCF} from "@skedwards88/shared-components/src/logic/sendAnalyticsCF";
import {useMetadataContext} from "@skedwards88/shared-components/src/components/MetadataContextProvider";

export default function Heart({
  setDisplay,
  appName,
  shareText,
  repoName,
  url,
}: {
  setDisplay: React.Dispatch<React.SetStateAction<DisplayState>>;
  appName: string;
  shareText: string;
  repoName: string;
  url: string;
}): React.JSX.Element {
  const {userId, sessionId} = useMetadataContext();

  return (
    <div className="App info">
      <h1>{appName}</h1>
      <div className="infoText">
        <p>Like this game? Share it with your friends.</p>
        <Share
          appName={appName}
          text={shareText}
          url={url}
          className="textButton"
          buttonText="Share"
          origin="heart"
        />
        <hr />
        <p>
          Join our{" "}
          <a
            href="https://www.patreon.com/TwistedTrailGames"
            onClick={() => {
              sendAnalyticsCF({
                userId,
                sessionId,
                analyticsToLog: [
                  {
                    eventName: "click_patreon_link",
                    eventInfo: {origin: "heart"},
                  },
                ],
              });
            }}
          >
            <strong>FREE</strong> Patreon
          </a>{" "}
          to learn about new releases.
        </p>
        <hr />
        <p>
          Want more games? See all of our puzzle games at{" "}
          <a
            href="https://twistedtrailgames.com/"
            onClick={() => {
              sendAnalyticsCF({
                userId,
                sessionId,
                analyticsToLog: [
                  {
                    eventName: "click_ttg_link",
                    eventInfo: {origin: "heart"},
                  },
                ],
              });
            }}
          >
            TwistedTrailGames.com
          </a>
          .
        </p>
        <hr />
        <p>Thanks to our playtesters!</p>
        <small>
          Armand R, Brian J, Clayton E, Eloise C, James E, Jenni C, Joe C, Molly
          K, Olivia C, Rudy Y
        </small>
        <hr />
        <p>Music from #Uppbeat (free for Creators!):</p>
        <p>https://uppbeat.io/t/avbe/choose-your-player</p>
        <hr />
        <p>
          Feedback?{" "}
          <a
            href={`https://github.com/skedwards88/${repoName}/issues/new/choose`}
          >
            Open an issue
          </a>{" "}
          on GitHub or email TwistedTrailGames@gmail.com.
        </p>
        <hr />
        <a href="./privacy.html" className="blockElement">
          Privacy policy
        </a>
        <small>tl;dr: We collect anonymous data about game play</small>
      </div>
      <button
        className="textButton"
        onClick={() => {
          setDisplay("game");
        }}
      >
        Close
      </button>
      <small id="rulesVersion">version {packageJson.version}</small>
    </div>
  );
}
