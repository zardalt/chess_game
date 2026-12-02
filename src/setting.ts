import Chess from "./chess.js";
import ChessState from "./chess_state.js";
import { $id, assert, getFromStorage, setToStorage } from "./utils.js";

type UserSettings = {
  rotateBoard: boolean;
};

const userSettings: UserSettings = getFromStorage("settings", {
  rotateBoard: true,
});

function persistSettings() {
  setToStorage("settings", userSettings);
}

export function initializeSettingEvents() {
  const duringGameSettings = $id("duringGameSettings");

  const rotateBoard = duringGameSettings!.querySelector(
    ".rotate input",
  ) as HTMLInputElement;

  assert(rotateBoard);
  rotateBoard.checked = userSettings.rotateBoard;
  rotateBoard.addEventListener("input", (e) => {
    userSettings.rotateBoard = (e.currentTarget as HTMLInputElement).checked;
    ChessState.rotateBoard();
    persistSettings();
  });
}

export default userSettings;
