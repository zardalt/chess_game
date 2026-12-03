import ChessAnimation from "./animation.js";
import Chess, { startNewGame } from "./chess.js";
import ChessState from "./chess_state.js";
import { notifyPlayer } from "./dialog.js";
import { $id, assert, getFromStorage, setToStorage } from "./utils.js";

const duringGameSettings = $id("duringGameSettings");
assert(duringGameSettings);

const ctas = duringGameSettings!.querySelector(".ctas") as HTMLDivElement,
  checkboxes = duringGameSettings!.querySelector(
    "#checkboxes",
  ) as HTMLDivElement;
assert(ctas instanceof HTMLDivElement);
assert(checkboxes instanceof HTMLDivElement);

const userSettings = getFromStorage("settings", {
  rotateBoard: true,
  pairId: "35",
  animationSpeed: 50,
  showSettingBeforeEveryGame: true,
  gameSettings: {
    timer: {
      enabled: false,
      timerValue: 10,
    },
    startingPiece: "white",
    allowHistory: true,
    allowAutomaticDraws: true,
  },
});

function persistSettings() {
  setToStorage("settings", userSettings);
}

const pairs = {
  "10": ["#eeeed2", "#769656"],
  "14": ["#eeeed2", "#000000"],
  "15": ["#eeeed2", "teal"],
  "21": ["#baca44", "#eeeed2"],
  "23": ["#baca44", "#ffffff"],
  "24": ["#baca44", "#000000"],
  "25": ["#baca44", "teal"],
  "30": ["#ffffff", "#769656"],
  "32": ["#ffffff", "#baca44"],
  "34": ["#ffffff", "#000000"],
  "35": ["#ffffff", "teal"],
  "40": ["#000000", "#769656"],
  "41": ["#000000", "#eeeed2"],
  "42": ["#000000", "#baca44"],
  "43": ["#000000", "#ffffff"],
  "45": ["#000000", "teal"],
  "51": ["teal", "#eeeed2"],
  "52": ["teal", "#baca44"],
  "53": ["teal", "#ffffff"],
  "54": ["teal", "#000000"],
  "01": ["#769656", "#eeeed2"],
  "03": ["#769656", "#ffffff"],
  "04": ["#769656", "#000000"],
} as const;

function changeColor(pairId: keyof typeof pairs) {
  const pair = pairs[pairId];
  document.body.style.setProperty("--primary", pair[0]);
  document.body.style.setProperty("--accent", pair[1]);
}

function initColorsSetting() {
  // apply the current colors loaded from localStorage
  changeColor(userSettings.pairId as keyof typeof pairs);

  const colorPicker = $id("colorPicker");
  assert(colorPicker);

  for (const key in pairs) {
    if (pairs.hasOwnProperty(key)) {
      const pair = pairs[key as keyof typeof pairs];

      const pairContainer = document.createElement("button"),
        color1 = document.createElement("span"),
        color2 = document.createElement("span");

      if (userSettings.pairId === key) pairContainer.classList.add("selected");

      pairContainer.addEventListener("click", () => {
        if (key === userSettings.pairId) return;

        colorPicker?.querySelector(".selected")?.classList.remove("selected");
        pairContainer.classList.add("selected");
        userSettings.pairId = key;
        changeColor(key as keyof typeof pairs);

        persistSettings();
      });

      color1.style.setProperty("--color", pair[0]);
      color2.style.setProperty("--color", pair[1]);

      pairContainer.append(color1, color2);
      colorPicker?.appendChild(pairContainer);
    }
  }
}

function initRotateSetting() {
  const rotateBoard = checkboxes!.querySelector(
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

function initAnimationSetting() {
  ChessAnimation.PIECE_MOVE_ANIMATION_OPTIONS.duration =
    userSettings.animationSpeed * 10;

  const animationSpeed = duringGameSettings?.querySelector(
    ".animation input",
  ) as HTMLInputElement;
  assert(animationSpeed instanceof HTMLInputElement);

  animationSpeed.value = String(userSettings.animationSpeed);

  animationSpeed.addEventListener("change", (e) => {
    const newSpeed = (e.target as HTMLInputElement).valueAsNumber;

    userSettings.animationSpeed = newSpeed;
    ChessAnimation.PIECE_MOVE_ANIMATION_OPTIONS.duration = newSpeed * 10;
    persistSettings();
  });
}

function initNewGameSetting() {
  const newGame = ctas!.querySelector(".new-game") as HTMLButtonElement;
  assert(newGame instanceof HTMLButtonElement);

  newGame.addEventListener("click", async () => {
    const response = await notifyPlayer(
      "New Game",
      "Are you sure you want to discard this current game and start a new one?",
      ["Continue Game", "Start New Game"],
    );

    Chess.notificationDialog.dialog.close();

    switch (response) {
      case "Continue Game":
        break;
      case "Start New Game":
        startNewGame();
        break;
    }
  });
}

function initShowSettingBeforeEveryGameSetting() {
  const input = checkboxes.querySelector(
    "#showSettingBeforeGame",
  ) as HTMLInputElement;
  assert(input instanceof HTMLInputElement);

  input.checked = userSettings.showSettingBeforeEveryGame;
  input.addEventListener("input", (e) => {
    userSettings.showSettingBeforeEveryGame = (
      e.currentTarget as HTMLInputElement
    ).checked;
    persistSettings();
  });
}

export function initializeSettingEvents() {
  initRotateSetting();
  initColorsSetting();
  initAnimationSetting();
  initNewGameSetting();
  initShowSettingBeforeEveryGameSetting();

  initPreGameSetting();
}

function initPreGameSetting() {
  const timerValue = $id("timerValue") as HTMLInputElement;
  const enableTimer = $id("enableTimer") as HTMLInputElement;
  const startingPiece = $id("startingPiece") as HTMLSelectElement;
  const enableHistory = $id("enableHistory") as HTMLInputElement;
  const enableAutomaticDraws = $id("enableAutomaticDraws") as HTMLInputElement;
  assert(timerValue instanceof HTMLInputElement);
  assert(enableTimer instanceof HTMLInputElement);
  assert(startingPiece instanceof HTMLSelectElement);
  assert(enableHistory instanceof HTMLInputElement);
  assert(enableAutomaticDraws instanceof HTMLInputElement);

  timerValue.disabled = !userSettings.gameSettings.timer.enabled;
  timerValue.value = String(userSettings.gameSettings.timer.timerValue);
  enableTimer.checked = userSettings.gameSettings.timer.enabled;
  enableHistory.checked = userSettings.gameSettings.allowHistory;
  startingPiece.value = userSettings.gameSettings.startingPiece;
  enableAutomaticDraws.checked = userSettings.gameSettings.allowAutomaticDraws;

  Chess.preGameSettings.form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const formData = new FormData(e.target as HTMLFormElement);

    const enableTimer = formData.get("enableTimer") === "on";
    const timerValueAsNumber = Number(
      enableTimer
        ? formData.get("timerValue")
        : userSettings.gameSettings.timer.timerValue,
    );

    if (timerValueAsNumber < 0.5 || timerValueAsNumber > 120) {
      await notifyPlayer(
        "Invalid Range",
        "Timer cannot be less than 0.5 or greater than 120. Your current timer value is " +
          timerValueAsNumber +
          " minutes.",
        ["Change Timer"],
      );
      Chess.notificationDialog.dialog.close();
      timerValue.focus();
      return;
    }

    userSettings.gameSettings = {
      timer: {
        enabled: enableTimer,
        timerValue: Number.isNaN(timerValueAsNumber) ? 10 : timerValueAsNumber,
      },
      allowAutomaticDraws: formData.get("enableAutomaticDraws") === "on",
      allowHistory: formData.get("enableHistory") === "on",
      startingPiece: (formData.get("startingPiece") as string) || "white",
    };

    persistSettings();
    Chess.preGameSettings.dialog.close();
  });

  enableTimer.addEventListener("input", (e) => {
    timerValue.disabled = !(e.target as HTMLInputElement).checked;
  });
}

export function showPreGameSettings() {
  if (!userSettings.showSettingBeforeEveryGame) return;

  Chess.preGameSettings.dialog.showModal();
}

export default userSettings;
