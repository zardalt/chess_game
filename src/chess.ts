import Board from "./board.js";
import ChessState from "./chess_state.js";
import { initializeDialogEvents } from "./dialog.js";
import { initializeSettingEvents, showPreGameSettings } from "./setting.js";
import Bishop from "./pieces/bishop.js";
import King from "./pieces/king.js";
import Knight from "./pieces/knight.js";
import Pawn from "./pieces/pawn.js";
import Queen from "./pieces/queen.js";
import Rook from "./pieces/rook.js";
import { assert, $id, Trick } from "./utils.js";

const programStartup = $id("programStartup") as HTMLDivElement;
export type PieceImgs = `${PieceType}-${MinifiedPieceColor}`;

export type CapturedPieces = Record<
  "white" | "black",
  {
    pawns: HTMLDivElement;
    knights: HTMLDivElement;
    bishops: HTMLDivElement;
    rooks: HTMLDivElement;
    queen: HTMLDivElement;
  }
>;

type Chess = {
  rankNotation: "abcdefgh";
  fileNotation: "12345678";
  pawnPromotionPopover: HTMLDivElement;
  gameResultDialog: {
    dialog: HTMLDialogElement;
    blackKingImg: HTMLImageElement;
    whiteKingImg: HTMLImageElement;
    result: HTMLParagraphElement;
    resultInfo: HTMLParagraphElement;
    newGameBtn: HTMLButtonElement;
    closeDialogBtn: HTMLButtonElement;
  };
  notificationDialog: {
    dialog: HTMLDialogElement;
    errTitle: HTMLParagraphElement;
    errDesc: HTMLParagraphElement;
    ctas: HTMLDivElement;
  };
  preGameSettings: {
    dialog: HTMLDialogElement;
    form: HTMLFormElement;
  };
  capturedPieces: CapturedPieces;
  convertNumericPosToAlpha(n: number): string;
  convertAlphaToNumericPos(pos: string): number;
  piecesImgs: Record<string, PieceImgs>;
  getImgPath(piece: string): string;
  offsetPosition(ltrPos: string, offsetUnit: [number, number]): string;
  getOppPieceColor(): PieceColor;
  getOppKingPos(): string;
  getKingPos(): string;
};

const Chess: Chess = {
  rankNotation: "abcdefgh",
  fileNotation: "12345678",
  pawnPromotionPopover: $id("pawnPromotion") as HTMLDivElement,
  gameResultDialog: {
    dialog: $id("resultDialog") as HTMLDialogElement,
    blackKingImg: $id("blackKingImg") as HTMLImageElement,
    whiteKingImg: $id("whiteKingImg") as HTMLImageElement,
    result: $id("result") as HTMLParagraphElement,
    resultInfo: $id("resultInfo") as HTMLParagraphElement,
    newGameBtn: $id("resultNewGame") as HTMLButtonElement,
    closeDialogBtn: $id("closeDialog") as HTMLButtonElement,
  },
  notificationDialog: {
    dialog: $id("notificationDialog") as HTMLDialogElement,
    errTitle: $id("errTitle") as HTMLParagraphElement,
    errDesc: $id("errDesc") as HTMLParagraphElement,
    ctas: $id("ctas") as HTMLDivElement,
  },
  preGameSettings: {
    dialog: Trick($id("preGameSettings")),
    form: Trick($id("preGameForm")),
  },
  capturedPieces: Trick({
    white: {},
    black: {},
  }),
  convertNumericPosToAlpha(n) {
    const rank = this.rankNotation[n % 8]!;
    const file = this.fileNotation[7 - Math.floor(n / 8)];

    assert(rank);
    assert(file);

    return rank + file;
  },
  convertAlphaToNumericPos(pos: string): number {
    return 8 * (Number(pos[1]!) - 1) + this.rankNotation.indexOf(pos[0]!);
  },
  piecesImgs: {
    BLACK_ROOK: "rook-b",
    BLACK_KNIGHT: "knight-b",
    BLACK_BISHOP: "bishop-b",
    BLACK_KING: "king-b",
    BLACK_QUEEN: "queen-b",
    BLACK_PAWN: "pawn-b",
    WHITE_ROOK: "rook-w",
    WHITE_PAWN: "pawn-w",
    WHITE_KNIGHT: "knight-w",
    WHITE_BISHOP: "bishop-w",
    WHITE_KING: "king-w",
    WHITE_QUEEN: "queen-w",
  },
  getImgPath(piece) {
    return `../assets/pieces/${piece}.svg`;
  },
  offsetPosition(ltrPos, offsetUnit): string {
    assert(ltrPos.length === 2);

    const currLtrInd = [...this.rankNotation].findIndex(
      (ltr) => ltr === ltrPos[0],
    );
    const currNumInd = [...this.fileNotation].findIndex(
      (num) => num === ltrPos[1],
    );

    assert(currLtrInd !== undefined);
    assert(currNumInd !== undefined);

    const newLtr = this.rankNotation[currLtrInd + offsetUnit[0]]!;
    const newNum = this.fileNotation[currNumInd + offsetUnit[1]];

    assert(newLtr !== undefined);
    assert(newNum !== undefined);

    return newLtr + newNum;
  },
  getOppPieceColor() {
    return ChessState.turn === "white" ? "black" : "white";
  },
  getOppKingPos() {
    return ChessState.turn === "white"
      ? ChessState.blackKingPos
      : ChessState.whiteKingPos;
  },
  getKingPos() {
    return ChessState.turn === "black"
      ? ChessState.blackKingPos
      : ChessState.whiteKingPos;
  },
};

export default Chess;

export type PieceColor = "black" | "white";
export type MinifiedPieceColor = "b" | "w";
export type PieceType =
  "pawn" | "queen" | "rook" | "bishop" | "king" | "knight";
export type PawnState = {
  hasMoved?: boolean;
  enPassantLiable?: boolean;
};
export type RookState = {
  hasMoved: boolean;
};
export type KingState = {
  hasCastled: boolean;
  hasMoved: boolean;
};

export type Pieces = Pawn | Rook | Knight | Bishop | Queen | King;
export type TypeofPieces =
  | typeof Pawn
  | typeof Rook
  | typeof Knight
  | typeof Bishop
  | typeof Queen
  | typeof King;
export type PieceState = PawnState | RookState | KingState;

export type PieceMoves = {
  move: string[];
  capture: string[];
};
export type PawnMoves = {
  move: string[];
  capture: {
    capture: string[];
    enPassant?: [string, string];
  };
  promote: {
    move?: string;
    capture: string[];
  };
};
export type KingMoves = PieceMoves & {
  castle: [string, string, string][];
};

export type PieceInfo = {
  img?: string;
  pieceName?: PieceType;
  pieceColor?: PieceColor;
  pieceState?: PieceState | null;
  piece?: Pieces | undefined;
  element: HTMLButtonElement;
};

function initChess() {
  if (localStorage.getItem("savedGame") === null) {
    startChess();
    return;
  }

  programStartup.children
    .item(0)
    ?.addEventListener("click", () => startChess());

  programStartup.children
    .item(1)
    ?.addEventListener("click", () => startChess(true));
}

const board = document.getElementById("chessBoard") as HTMLDivElement;
assert(board instanceof HTMLDivElement);

function startChess(loadPreviousGame = false) {
  programStartup.innerHTML = "";
  startNewGame(loadPreviousGame);
}

export function startNewGame(loadPreviousGame = false) {
  board.innerHTML = "";
  new Board(board, loadPreviousGame);

  initializeDialogEvents();
  initializeSettingEvents();
  showPreGameSettings();
}

initChess();
