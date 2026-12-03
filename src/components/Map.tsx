import React from "react";
import type {PuzzleId, PuzzleType} from "../logic/puzzles";
import {puzzles} from "../logic/puzzles";
import {useGameContext} from "./GameContextProvider";
import {getLowestIncompletePuzzle} from "../logic/getLowestIncompletePuzzle";
import {campaignIsCompleteQ} from "../logic/campaignIsCompleteQ";
import {firstPuzzleId, lastCampaignPuzzleId, mapTypes} from "../logic/puzzles";
import type {DisplayState} from "./App";
import type {GamePayload} from "../logic/gameReducer";

function assembleMap(
  puzzleId: PuzzleId,
  mapData = new Map<
    PuzzleType,
    Map<string, {roomName: string; puzzleID: PuzzleId}[]>
  >(),
): Map<PuzzleType, Map<string, {roomName: string; puzzleID: PuzzleId}[]>> {
  const puzzle = puzzles[puzzleId];

  // should never get hit but is required for TS
  if (puzzle == null) {
    throw new Error("Puzzle not found");
  }

  const {type, station, roomName, nextPuzzle} = puzzle;

  let typeMap = mapData.get(type);
  if (!typeMap) {
    typeMap = new Map();
    mapData.set(type, typeMap);
  }

  let stationList = typeMap.get(station);
  if (!stationList) {
    stationList = [];
    typeMap.set(station, stationList);
  }

  stationList.push({roomName, puzzleID: puzzleId});

  if (nextPuzzle != null) {
    assembleMap(nextPuzzle, mapData);
  }

  return mapData;
}

function TopLevelMapEntry({
  topLevelKey,
  topLevelEntry,
  stationOnDisplay,
  setStationOnDisplay,
  typeOnDisplay,
  setTypeOnDisplay,
  setDisplay,
  dispatchGameState,
  completedLevels,
  campaignIsComplete,
  lowestUnsolvedCampaignRoom,
}: {
  topLevelKey: PuzzleType;
  topLevelEntry: Map<
    string,
    {
      roomName: string;
      puzzleID: PuzzleId;
    }[]
  >;
  stationOnDisplay: string | null;
  setStationOnDisplay: React.Dispatch<React.SetStateAction<string | null>>;
  typeOnDisplay: PuzzleType | null;
  setTypeOnDisplay: React.Dispatch<React.SetStateAction<PuzzleType | null>>;
  setDisplay: React.Dispatch<React.SetStateAction<DisplayState>>;
  dispatchGameState: React.Dispatch<GamePayload>;
  completedLevels: PuzzleId[];
  campaignIsComplete: boolean;
  lowestUnsolvedCampaignRoom: PuzzleId | undefined;
}): React.JSX.Element {
  const stationElements: React.JSX.Element[] = [];

  if (typeOnDisplay === topLevelKey) {
    for (const [stationLevelKey, stationLevelEntry] of topLevelEntry) {
      stationElements.push(
        <StationLevelMapEntry
          key={stationLevelKey}
          stationName={stationLevelKey}
          roomDatas={stationLevelEntry}
          stationOnDisplay={stationOnDisplay}
          setStationOnDisplay={setStationOnDisplay}
          setDisplay={setDisplay}
          dispatchGameState={dispatchGameState}
          completedLevels={completedLevels}
          campaignIsComplete={campaignIsComplete}
          lowestUnsolvedCampaignRoom={lowestUnsolvedCampaignRoom}
        />,
      );
    }
  }

  const bonusIsLocked =
    !campaignIsComplete && topLevelKey !== mapTypes.campaign;
  return (
    <div>
      <button
        className="mapTypeButton textButton"
        onClick={() => {
          if (typeOnDisplay === topLevelKey) {
            setTypeOnDisplay(null);
          } else {
            setTypeOnDisplay(topLevelKey);
          }
        }}
        disabled={bonusIsLocked}
      >
        {topLevelKey} Stations
        {bonusIsLocked ? (
          <small>Complete the campaign to unlock the bonus stations</small>
        ) : null}
      </button>
      {stationElements}
    </div>
  );
}

function StationLevelMapEntry({
  stationName,
  roomDatas,
  stationOnDisplay,
  setStationOnDisplay,
  setDisplay,
  dispatchGameState,
  completedLevels,
  campaignIsComplete,
  lowestUnsolvedCampaignRoom,
}: {
  stationName: string;
  roomDatas: {
    roomName: string;
    puzzleID: PuzzleId;
  }[];
  stationOnDisplay: string | null;
  setStationOnDisplay: React.Dispatch<React.SetStateAction<string | null>>;
  setDisplay: React.Dispatch<React.SetStateAction<DisplayState>>;
  dispatchGameState: React.Dispatch<GamePayload>;
  completedLevels: PuzzleId[];
  campaignIsComplete: boolean;
  lowestUnsolvedCampaignRoom: PuzzleId | undefined;
}): React.JSX.Element {
  let roomElements: React.JSX.Element[] = [];
  if (stationOnDisplay === stationName) {
    const lowestUnsolvedIndex = roomDatas.findIndex(
      (roomData) => !completedLevels.includes(roomData.puzzleID),
    );

    roomElements = roomDatas.map((roomData, index) => (
      <RoomLevelMapEntry
        key={`${stationName}-${roomData.roomName}`}
        roomName={roomData.roomName}
        puzzleID={roomData.puzzleID}
        setDisplay={setDisplay}
        dispatchGameState={dispatchGameState}
        completedLevels={completedLevels}
        campaignIsComplete={campaignIsComplete}
        lowestUnsolvedCampaignRoom={lowestUnsolvedCampaignRoom}
        isLowestUnsolvedOrLower={index <= lowestUnsolvedIndex}
      />
    ));
  }

  let stationIsAvailable;
  if (campaignIsComplete) {
    // If the campaign is complete, all bonus stations
    // and all campaign stations are unlocked
    stationIsAvailable = true;
  } else {
    // If this is the lowest unsolved level in the campaign,
    // the corresponding station is available
    stationIsAvailable = roomDatas.some(
      (roomData) => roomData.puzzleID === lowestUnsolvedCampaignRoom,
    );

    // If any puzzle in the station has been completed, the station is available
    if (!stationIsAvailable) {
      stationIsAvailable = roomDatas.some((roomData) =>
        completedLevels.includes(roomData.puzzleID),
      );
    }
  }

  const numCompletedRooms = roomDatas.filter((roomData) =>
    completedLevels.includes(roomData.puzzleID),
  ).length;
  const totalNumRooms = Object.keys(roomDatas).length;

  return (
    <div className="mapStationBlock">
      <button
        className="mapStationButton textButton"
        disabled={!stationIsAvailable}
        onClick={() => {
          if (stationOnDisplay === stationName) {
            setStationOnDisplay(null);
          } else {
            setStationOnDisplay(stationName);
          }
        }}
      >
        {stationName}
        {!stationIsAvailable ? (
          <small>Complete the earlier stations to unlock this station</small>
        ) : (
          <div>
            {numCompletedRooms} / {totalNumRooms}
          </div>
        )}
      </button>
      {roomElements}
    </div>
  );
}

function RoomLevelMapEntry({
  roomName,
  puzzleID,
  setDisplay,
  dispatchGameState,
  completedLevels,
  campaignIsComplete,
  lowestUnsolvedCampaignRoom,
  isLowestUnsolvedOrLower,
}: {
  roomName: string;
  puzzleID: PuzzleId;
  setDisplay: React.Dispatch<React.SetStateAction<DisplayState>>;
  dispatchGameState: React.Dispatch<GamePayload>;
  completedLevels: PuzzleId[];
  campaignIsComplete: boolean;

  lowestUnsolvedCampaignRoom: PuzzleId | undefined;
  isLowestUnsolvedOrLower: boolean;
}): React.JSX.Element {
  // The room is available if:
  // - you previously solved it (i.e. it is in the completedLevels list)
  // - the campaign is not complete AND this is the lowest unsolved level in the campaign
  // - the campaign is complete AND it is the lowest unsolved level of a bonus station
  let roomIsAvailable = false;
  if (completedLevels.includes(puzzleID)) {
    roomIsAvailable = true;
  } else if (!campaignIsComplete && puzzleID === lowestUnsolvedCampaignRoom) {
    roomIsAvailable = true;
  } else if (campaignIsComplete && isLowestUnsolvedOrLower) {
    roomIsAvailable = true;
  }

  return (
    <button
      className="mapRoomButton textButton"
      disabled={!roomIsAvailable}
      onClick={() => {
        dispatchGameState({action: "newGame", puzzleID});
        setDisplay("game");
      }}
    >
      <div>{roomName}</div>
      {!roomIsAvailable ? (
        <small>Complete the earlier levels to unlock this level</small>
      ) : null}
    </button>
  );
}

export default function GameMap({
  setDisplay,
}: {
  setDisplay: React.Dispatch<React.SetStateAction<DisplayState>>;
}): React.JSX.Element {
  const {gameState, dispatchGameState, completedLevels} = useGameContext();

  // If current station is custom, then the map will be fully collapsed
  const currentStation = gameState.station;
  const currentStationType =
    gameState.puzzleID === "custom" ? null : puzzles[gameState.puzzleID].type;

  const [stationOnDisplay, setStationOnDisplay] = React.useState<string | null>(
    currentStation,
  );

  // If on the last puzzle in the campaign, collapse the map
  // If current station is custom, then the map will also be fully collapsed since currentStationType is undefined
  const [typeOnDisplay, setTypeOnDisplay] = React.useState<PuzzleType | null>(
    gameState.puzzleID === lastCampaignPuzzleId ? null : currentStationType,
  );

  const campaignIsComplete = campaignIsCompleteQ(completedLevels);

  // mapData is a map (keys = type names) of maps (keys = station names) of arrays of objects (containing room data)
  const mapData = assembleMap(firstPuzzleId);

  const lowestUnsolvedCampaignRoom = !campaignIsComplete
    ? getLowestIncompletePuzzle(completedLevels)
    : undefined;

  const mapElements: React.JSX.Element[] = [];
  for (const [topLevelKey, topLevelEntry] of mapData) {
    mapElements.push(
      <TopLevelMapEntry
        key={topLevelKey}
        topLevelKey={topLevelKey}
        topLevelEntry={topLevelEntry}
        stationOnDisplay={stationOnDisplay}
        setStationOnDisplay={setStationOnDisplay}
        typeOnDisplay={typeOnDisplay}
        setTypeOnDisplay={setTypeOnDisplay}
        setDisplay={setDisplay}
        dispatchGameState={dispatchGameState}
        completedLevels={completedLevels}
        campaignIsComplete={campaignIsComplete}
        lowestUnsolvedCampaignRoom={lowestUnsolvedCampaignRoom}
      />,
    );
  }

  return (
    <div id="map">
      <div className="sticky">
        <button
          onClick={() => {
            setDisplay("game");
          }}
          className="mapTypeButton textButton"
        >
          Return to current room
        </button>
        {lowestUnsolvedCampaignRoom != null ? (
          <button
            onClick={() => {
              dispatchGameState({
                action: "newGame",
                puzzleID: lowestUnsolvedCampaignRoom,
              });
              setDisplay("game");
            }}
            className="mapTypeButton textButton"
          >
            Go to furthest unlocked room
          </button>
        ) : null}
      </div>
      {mapElements}
    </div>
  );
}
