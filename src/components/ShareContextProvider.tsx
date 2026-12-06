import {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";
import {getSeedFromDate} from "@skedwards88/shared-components/src/logic/getSeedFromDate";
import {useMetadataContext} from "@skedwards88/shared-components/src/components/MetadataContextProvider";
import {sendAnalyticsCF} from "@skedwards88/shared-components/src/logic/sendAnalyticsCF";
import {getFromStorage} from "@skedwards88/shared-components/src/logic/safeStorage";
import {
  isNonNegativeInteger,
  isYYYYMMDDString,
  parseFromGuard,
} from "@skedwards88/shared-components/src/logic/validators";

type ShareContextType = {
  hintsRemaining: number;
  setHintsRemaining: React.Dispatch<React.SetStateAction<number>>;
  shareAndCapHints: (params: ShareAndCapHintsParams) => void;
  maxHints: number;
};

type ShareAndCapHintsParams = {
  appName: string;
  text: string;
  url: string;
  seed?: string | undefined;
  origin: string;
};

const ShareContext = createContext<ShareContextType | undefined>(undefined);

export function ShareContextProvider({
  children,
}: {
  children: React.JSX.Element;
}): React.JSX.Element {
  const {userId, sessionId} = useMetadataContext();

  const maxHints = 5;

  const savedHintsLastReset = getFromStorage(
    "deepSpaceSlimeSavedHintsLastReset",
    (input) => parseFromGuard(input, isYYYYMMDDString),
  );
  const today = getSeedFromDate();

  const [hintsLastReset, setHintsLastReset] = useState<string>(
    savedHintsLastReset ?? today,
  );

  useEffect(() => {
    window.localStorage.setItem(
      "deepSpaceSlimeSavedHintsLastReset",
      JSON.stringify(hintsLastReset),
    );
  }, [hintsLastReset]);

  const savedHintsRemaining = getFromStorage(
    "deepSpaceSlimeSavedHintsRemaining",
    (input) => parseFromGuard(input, isNonNegativeInteger),
  );

  const [hintsRemaining, setHintsRemaining] = useState<number>(
    savedHintsRemaining ?? maxHints,
  );

  useEffect(() => {
    window.localStorage.setItem(
      "deepSpaceSlimeSavedHintsRemaining",
      JSON.stringify(hintsRemaining),
    );
  }, [hintsRemaining]);

  if (hintsLastReset !== today) {
    setHintsLastReset(today);
    setHintsRemaining(maxHints);
  }

  const shareAndCapHints = useCallback(
    ({appName, text, url, seed, origin}: ShareAndCapHintsParams): void => {
      const fullUrl = seed != null ? `${url}?id=${seed}` : url;

      navigator
        .share({
          title: appName,
          text: `${text}\n\n`,
          url: fullUrl,
        })
        .then(() => {
          setHintsRemaining(maxHints);
          sendAnalyticsCF({
            userId,
            sessionId,
            analyticsToLog: [{eventName: "share", eventInfo: {origin}}],
          });
        })
        .catch((error: unknown) => {
          console.warn("Error sharing or share was canceled", error);
        });
    },
    [sessionId, userId],
  );

  const value = useMemo(
    () => ({
      hintsRemaining,
      setHintsRemaining,
      shareAndCapHints,
      maxHints,
    }),
    [hintsRemaining, setHintsRemaining, shareAndCapHints, maxHints],
  );

  return (
    <ShareContext.Provider value={value}>{children}</ShareContext.Provider>
  );
}

export function useShareContext(): ShareContextType {
  const context = useContext(ShareContext);
  if (context === undefined) {
    throw new Error(
      "useShareContext must be used within a ShareContextProvider",
    );
  }
  return context;
}
