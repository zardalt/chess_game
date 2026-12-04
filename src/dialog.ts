import Chess, { PieceColor, PieceType, startNewGame } from "./chess.js";
import ChessState from "./chess_state.js";
import { capitalizeFirstLetter, match, playSound, dbg } from "./utils.js";

type PromotionPieces = Omit<Omit<PieceType, "pawn">, "king">;
const promotionPieces: PromotionPieces[] = [
  "rook",
  "knight",
  "bishop",
  "queen",
];

type GameResult = WinResult | DrawResult;

type WinResult = {
  winner: PieceColor;
  reason: keyof typeof winReason;
};

const winReason = {
  "by checkmate":
    "Checkmate is a position in chess where a player's king is in check and there is no possible escape.",
  "by resignation":
    "Resignation occurs when a player resigns, conceding the game to the opponent while the opponent has a way of checkmating the resigned player.",
  "on time":
    "Winning on time happens when the opponent runs out of time, even though he may have had a superior position",
} as const;

type DrawResult = {
  reason: keyof typeof drawReason;
};

const drawReason = {
  "by stalemate":
    "Stalemate happens when the player to move has no legal move, but is not in check",
  "by dead positions":
    "A game is said to be in a dead position when neither player is able to checkmate the other by any legal sequence of moves.",
  "by agreement":
    "A draw by agreement happens when there is a mutual agreement between the players to draw the game",
  "by threefold repetition":
    "This most commonly occurs when neither side is able to avoid repeating moves three times without incurring a disadvantage. The occurrences of the position need not occur on consecutive moves.",
  "by fivefold repetition":
    "This most commonly occurs when neither side is able to avoid repeating moves five times without incurring a disadvantage. The occurrences of the position need not occur on consecutive moves.",
  "by fifty move rule":
    "This happens if during the previous fifty(50) moves, no pawn has been moved and no capture has been made and a player claimed the draw",
  "by seventy-five move rule":
    "This happens if during the previous seventy-five(75) moves, no pawn has been moved and no capture has been made",
  "on time":
    "Drawing on time happens when a player runs out of time, but no sequence of legal moves would have allowed the opponent to checkmate the player",
  "by resignation":
    "Drawing by resignation happens if a player resigns but no sequence of legal moves would have allowed the opponent to checkmate that player.",
} as const;

let popoverOpen = false;

const popoverCSS = [
  " --pawn-promotion-translate-direction: -100%; flex-direction: column",
  " --pawn-promotion-translate-direction: 100%; flex-direction: column-reverse",
] as const;

export async function getPawnPromotion(
  elem: HTMLButtonElement,
): Promise<PromotionPieces> {
  if (!popoverOpen) {
    // align the popover beside the cell it's going to
    const bcr = elem.getBoundingClientRect();
    if (ChessState.pieceFacingDown === ChessState.turn) {
      Chess.pawnPromotionPopover.style.cssText += popoverCSS[0];
      Chess.pawnPromotionPopover.style.translate = `${bcr.right}px ${bcr.top}px`;
    } else {
      Chess.pawnPromotionPopover.style.cssText += popoverCSS[1];
      Chess.pawnPromotionPopover.style.translate = `${bcr.right}px ${bcr.bottom - window.parseFloat(window.getComputedStyle(Chess.pawnPromotionPopover).getPropertyValue("max-height"))}px`;
    }

    Chess.pawnPromotionPopover.showPopover();
    playSound("notify");
    popoverOpen = true;
  } else {
    popoverOpen = false;
    Chess.pawnPromotionPopover.hidePopover();
    return Promise.reject();
  }

  const cntrl = new AbortController();

  Chess.pawnPromotionPopover.addEventListener(
    "beforetoggle",
    (e) => {
      if (e.newState === "closed") {
        setTimeout(() => {
          popoverOpen = false;
        }, 200);
        cntrl.abort();
        return;
      }
    },
    { signal: cntrl.signal },
  );

  const result = await new Promise((resolve) => {
    [...Chess.pawnPromotionPopover.children].forEach((child, index) => {
      child.querySelector("img")!.src = Chess.getImgPath(
        promotionPieces[index]! + `-${ChessState.turn[0]}`,
      );

      child.addEventListener(
        "click",
        () => {
          playSound("click");
          resolve(promotionPieces[index]);
        },
        { signal: cntrl.signal },
      );
    });
  });

  Chess.pawnPromotionPopover.hidePopover();
  return result as PromotionPieces;
}

export function declareResult(result: GameResult) {
  const gameResult = Chess.gameResultDialog;
  const [by, ...rest] = result.reason.split(" ");

  gameResult.whiteKingImg.classList.remove("dead");
  gameResult.blackKingImg.classList.remove("dead");

  if ((result as WinResult).winner) {
    gameResult.result.innerHTML = `${capitalizeFirstLetter((result as WinResult).winner)} wins ${by} <span>${rest}</span>`;
    gameResult.resultInfo.innerHTML = winReason[(result as WinResult).reason];
    match((result as WinResult).winner, {
      white: () => gameResult.blackKingImg,
      black: () => gameResult.whiteKingImg,
    }).classList.add("dead");
  }
  gameResult.dialog.showModal();
}

export function initializeDialogEvents() {
  Chess.gameResultDialog.closeDialogBtn.addEventListener("click", () => {
    Chess.gameResultDialog.dialog.close();
  });

  Chess.gameResultDialog.newGameBtn.addEventListener("click", () => {
    startNewGame();
  });
}

export function notifyPlayer<R extends string>(
  err: string,
  errDesc: string,
  result: R[],
): Promise<R> {
  Chess.notificationDialog.errTitle.textContent = err;
  Chess.notificationDialog.errDesc.textContent = errDesc;
  Chess.notificationDialog.ctas.innerHTML = "";

  return new Promise((resolve) => {
    result.forEach((btn) => {
      const button = document.createElement("button");
      button.textContent = btn;
      button.addEventListener("click", () => {
        resolve(btn);
      });

      Chess.notificationDialog.ctas.appendChild(button);
    });

    Chess.notificationDialog.dialog.showModal();
  });
}
