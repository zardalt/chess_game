import ChessAnimation from "./animation.js";
import ChessState from "./chess_state.js";
import { $id, assert, getFromStorage, setToStorage } from "./utils.js";

const duringGameSettings = $id("duringGameSettings");
assert(duringGameSettings);

const ctas = duringGameSettings!.querySelector(".ctas");
assert(ctas);

const userSettings = getFromStorage("settings", {
  rotateBoard: true,
  pairId: "35",
  animationSpeed: 50,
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

export function initializeSettingEvents() {
  initRotateSetting();
  initColorsSetting();
  initAnimationSetting();
}

export default userSettings;
