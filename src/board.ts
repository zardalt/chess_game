import Chess, {
  type PieceInfo,
  type MinifiedPieceColor,
  type PieceType,
  PieceImgs,
  PieceState,
  PieceColor,
  CapturedPieces,
} from "./chess.js";
import ChessState from "./chess_state.js";
import { notifyPlayer } from "./dialog.js";
import { isMultipleOf, match, playSound } from "./utils.js";

export default class Board {
  static playArea: HTMLDivElement;
  board: HTMLDivElement;

  colorOne = "#ffffff";
  colorTwo = "teal";

  pieceFacingDown: PieceColor = "white";

  defaultBoardSetup: Record<number, PieceImgs>;

  constructor(element: HTMLDivElement, loadPreviousGame = false) {
    this.board = element;

    if (!loadPreviousGame)
      this.defaultBoardSetup = {
        0: Chess.piecesImgs.BLACK_ROOK!,
        1: Chess.piecesImgs.BLACK_KNIGHT!,
        2: Chess.piecesImgs.BLACK_BISHOP!,
        3: Chess.piecesImgs.BLACK_QUEEN!,
        4: Chess.piecesImgs.BLACK_KING!,
        5: Chess.piecesImgs.BLACK_BISHOP!,
        6: Chess.piecesImgs.BLACK_KNIGHT!,
        7: Chess.piecesImgs.BLACK_ROOK!,
        8: Chess.piecesImgs.BLACK_PAWN!,
        9: Chess.piecesImgs.BLACK_PAWN!,
        10: Chess.piecesImgs.BLACK_PAWN!,
        11: Chess.piecesImgs.BLACK_PAWN!,
        12: Chess.piecesImgs.BLACK_PAWN!,
        13: Chess.piecesImgs.BLACK_PAWN!,
        14: Chess.piecesImgs.BLACK_PAWN!,
        15: Chess.piecesImgs.BLACK_PAWN!,
        // delete from here
        // 17: Chess.piecesImgs.BLACK_ROOK!,
        // 22: Chess.piecesImgs.BLACK_KNIGHT!,
        // 44: Chess.piecesImgs.WHITE_KING!,
        // to here
        48: Chess.piecesImgs.WHITE_PAWN!,
        49: Chess.piecesImgs.WHITE_PAWN!,
        50: Chess.piecesImgs.WHITE_PAWN!,
        51: Chess.piecesImgs.WHITE_PAWN!,
        52: Chess.piecesImgs.WHITE_PAWN!,
        53: Chess.piecesImgs.WHITE_PAWN!,
        54: Chess.piecesImgs.WHITE_PAWN!,
        55: Chess.piecesImgs.WHITE_PAWN!,
        56: Chess.piecesImgs.WHITE_ROOK!,
        57: Chess.piecesImgs.WHITE_KNIGHT!,
        58: Chess.piecesImgs.WHITE_BISHOP!,
        59: Chess.piecesImgs.WHITE_QUEEN!,
        60: Chess.piecesImgs.WHITE_KING!,
        61: Chess.piecesImgs.WHITE_BISHOP!,
        62: Chess.piecesImgs.WHITE_KNIGHT!,
        63: Chess.piecesImgs.WHITE_ROOK!,
      };
    // TODO: Write an algorithm that gets the previous game from localStorage and then
    // parses it to a boardSetup object
    else this.defaultBoardSetup = {};
    this.setupBoard();
  }

  setupBoard() {
    this.createComponents();
    this.placePieces();
    ChessState.addEvents();
    playSound("game-start")
      .then()
      .catch((err) => {
        if (err.name !== "NotAllowedError") return;

        notifyPlayer(
          "Autoplay Disabled",
          "Autoplay is disabled preventing the sound signifying the start of a game from playing. If you want to hear this sound, please enable autoplay for subsequent games.",
          ["Enable", "Cancel"],
        ).then((res) => {
          switch (res) {
            case "Enable":
              playSound("game-start");
            case "Cancel":
              Chess.notificationDialog.dialog.close();
          }
        });
      });
  }

  createComponents() {
    const rank1 = document.createElement("p");
    rank1.id = "whiteAlphabets";
    const rank2 = document.createElement("p");
    rank2.id = "blackAlphabets";
    const file1 = document.createElement("p");
    file1.id = "leftNumbers";
    const file2 = document.createElement("p");
    file2.id = "rightNumbers";

    const capturedPieces = document.createElement("div");
    capturedPieces.id = "capturedPieces";
    const whiteCapturedPieces = document.createElement("div");
    const blackCapturedPieces = document.createElement("div");

    (
      [
        "pawns",
        "rooks",
        "knights",
        "bishops",
        "queen",
      ] as (keyof CapturedPieces["white"])[]
    ).forEach((pieceType) => {
      const pieceContainer = document.createElement("div");
      pieceContainer.classList.add(pieceType);

      whiteCapturedPieces.appendChild(pieceContainer);
      Chess.capturedPieces.white[pieceType] = pieceContainer;

      const clonedElem = pieceContainer.cloneNode(true) as HTMLDivElement;
      blackCapturedPieces.appendChild(clonedElem);
      Chess.capturedPieces.black[pieceType] = clonedElem;
    });
    capturedPieces.append(whiteCapturedPieces, blackCapturedPieces);

    const playArea = document.createElement("div");
    playArea.id = "playArea";

    Chess.rankNotation.split("").forEach((rank) => {
      const span = document.createElement("span");
      span.textContent = rank;

      rank1.appendChild(span);
      rank2.appendChild(span.cloneNode(true));
    });

    Chess.fileNotation.split("").forEach((file) => {
      const span = document.createElement("span");
      span.textContent = file;

      file1.appendChild(span);
      file2.appendChild(span.cloneNode(true));
    });

    this.board.append(rank1, rank2, file1, file2, playArea);
    document.body.append(capturedPieces);
    Board.playArea = playArea;
  }

  placePieces() {
    for (let i = 0; i < 8; i++) {
      let cellClass = isMultipleOf(i, 2) ? "classOne" : "classTwo";

      for (let j = 0; j < 8; j++) {
        const loopIndex = i * 8 + j;
        const cellId = Chess.convertNumericPosToAlpha(loopIndex);

        const cell = document.createElement("button");
        cell.classList.add(cellClass);

        const pieceInfo: PieceInfo = {
          element: cell,
        };

        const cellPiece = document.createElement("img");

        cellPiece.draggable = false;
        const cellPieceImg = this.defaultBoardSetup[loopIndex];

        if (cellPieceImg) {
          const cellImg = Chess.getImgPath(cellPieceImg);

          cellPiece.src = cellImg;
          pieceInfo.img = cellImg;

          const splCellPieceImg = cellPieceImg.split("-") as [
            PieceType,
            MinifiedPieceColor,
          ];

          pieceInfo.pieceName = splCellPieceImg[0];

          pieceInfo.pieceColor = match(splCellPieceImg[1], {
            b: () => "black",
            w: () => "white",
          });

          pieceInfo.pieceState = match(
            splCellPieceImg[0],
            {
              king: () => {
                if (splCellPieceImg[1] === "b") {
                  ChessState.blackKingPos = cellId;
                } else ChessState.whiteKingPos = cellId;

                return { hasCastled: false } as PieceState;
              },
              pawn: () => {
                return {
                  hasMoved: false,
                  enPassantLiable: false,
                } as PieceState;
              },
              rook: () => {
                return { hasMoved: false } as PieceState;
              },
            },
            () => null,
          );

          match(pieceInfo.pieceColor!, {
            white: () => ChessState.whitePiecesPos,
            black: () => ChessState.blackPiecesPos,
          }).add(cellId);
        }

        cell.disabled = true;

        cell.appendChild(cellPiece);
        // cell.append(document.createTextNode(String(loopIndex)));
        Board.playArea.appendChild(cell);

        ChessState.boardState[cellId] = pieceInfo;

        cellClass = cellClass === "classOne" ? "classTwo" : "classOne";
      }
    }
  }
}
