import { Interactable } from "../node_modules/@interactjs/core/Interactable.d.js";
import "../node_modules/@interactjs/actions/drop/index.js";
import interact from "../node_modules/@interactjs/interact/index.js";
import ChessAnimation, { AnimationType } from "./animation.js";
import Board from "./board.js";
import Chess, {
  PieceInfo,
  PieceColor,
  PieceType,
  KingMoves,
  TypeofPieces,
  PawnMoves,
  PieceMoves,
  CapturedPieces,
} from "./chess.js";
import { declareResult, getPawnPromotion } from "./dialog.js";
import Bishop from "./pieces/bishop.js";
import King from "./pieces/king.js";
import Knight from "./pieces/knight.js";
import Pawn from "./pieces/pawn.js";
import Queen from "./pieces/queen.js";
import Rook from "./pieces/rook.js";
import {
  assert,
  match,
  Trick,
  emptyImage,
  playSound,
  ChessSounds,
} from "./utils.js";
import userSettings from "./setting.js";

type CaptureOptions = {
  toPos: string;
  targetPos?: string;
};

type ChessState = {
  boardState: Record<string, PieceInfo>;
  whitePiecesPos: Set<string>;
  blackPiecesPos: Set<string>;
  turn: PieceColor;
  pieceController: AbortController;
  hintController: AbortController;
  pieceFacingDown: PieceColor;
  hints: string[];
  interactables: Interactable[];
  currentHintPos: string | null;
  currentPromotionPopover: HTMLButtonElement[];
  pawnPromotionPopoverAnchor: HTMLButtonElement | null;
  whiteKingPos: string;
  blackKingPos: string;
  kingInCheck: PieceColor | null;
  allowedPositions: Set<string>;
  pieceClass: Record<PieceType, TypeofPieces>;
  isCheckMate: boolean;
  isStalemate: boolean;
  interrogatedPiecesTable: Record<string, Set<string>>;
  lastOperation: ChessSounds | null;
  addEvents: () => void;
  removeEvents: () => void;
  showHints: (pos: string) => void;
  hideHints: () => void;
  movePiece: (from: string, to: string, drag?: boolean) => Promise<void>;
  capturePiece: (
    from: string,
    captureOptions: CaptureOptions,
    drag?: boolean,
  ) => Promise<void>;
  promotePawn: (
    operationType: "move" | "capture",
    fromPos: string,
    toPos: string,
  ) => Promise<void>;
  castleKing: (
    kingCurrentPos: string,
    kingNewPos: string,
    rookCurrentPos: string,
    rookNewPos: string,
    drag?: boolean,
  ) => Promise<void>;
  postMove: (fromInfo: PieceInfo, toInfo: PieceInfo) => void;
  postRemove: (atInfo: PieceInfo) => void;
  detectCheck: () => void;
  markKingAsChecked: () => void;
  calculateAllowedPositions(pos: string, destination: string): string[];
  detectCheckAndStaleMate: () => void;
  postOperation: () => void;
  updateState: (
    operationType: AnimationType,
    fromState?: PieceInfo,
    toState?: PieceInfo,
  ) => void;
  updateCapturedElements: (capturePos: string) => void;
  switchTurn: () => void;
  detectResult: () => void;
  setInterrogatedPieces: () => void;
  rotateBoard: () => void;
};

const ChessState: ChessState = {
  boardState: {},
  whitePiecesPos: new Set(),
  blackPiecesPos: new Set(),
  turn: "white",
  pieceController: new AbortController(),
  hintController: new AbortController(),
  pieceFacingDown: "white",
  hints: [],
  interactables: [],
  currentHintPos: null,
  currentPromotionPopover: [],
  pawnPromotionPopoverAnchor: null,
  whiteKingPos: "e1",
  blackKingPos: "e8",
  kingInCheck: null,
  allowedPositions: new Set<string>(),
  pieceClass: {
    pawn: Pawn,
    rook: Rook,
    knight: Knight,
    bishop: Bishop,
    queen: Queen,
    king: King,
  },
  isCheckMate: false,
  isStalemate: false,
  interrogatedPiecesTable: {},
  lastOperation: null,

  addEvents() {
    this.pieceController = new AbortController();

    match(this.turn, {
      white: () => this.whitePiecesPos,
      black: () => this.blackPiecesPos,
    }).forEach((pos) => {
      const piece = this.boardState[pos]!;
      assert(piece?.pieceName);

      piece.element.disabled = false;

      const pieceClass = new this.pieceClass[piece.pieceName!](
        pos,
        this.pieceController.signal,
      );
      this.boardState[pos]!.piece = pieceClass;
      pieceClass.addEventListeners();
    });
  },

  removeEvents() {
    match(this.turn, {
      white: () => this.whitePiecesPos,
      black: () => this.blackPiecesPos,
    }).forEach((pos) => {
      const piece = this.boardState[pos]!;

      piece.element.disabled = true;
    });
    this.pieceController.abort();
  },

  showHints(pos) {
    if (ChessAnimation.isAnimating || this.currentHintPos === pos) return;

    this.hideHints();
    this.currentHintPos = pos;
    this.hintController = new AbortController();

    const piece = this.boardState[pos]!.piece!;
    assert(piece?.validMoves);

    const preDragOperation = () => {
      const img = this.boardState[pos]!.element.querySelector("img")!;

      img.style.cursor = "";
      img.style.zIndex = "0";
    };

    const createInteraction = (
      element: HTMLButtonElement,
      callback: () => any,
    ) => {
      return interact(element).dropzone({
        listeners: {
          drop() {
            preDragOperation();
            callback();
          },
        },
      });
    };

    // =================================
    // MOVE
    // =================================

    const moveOperation = async (toPos: string, drag: boolean = false) => {
      await this.movePiece(pos, toPos, drag);
      this.postOperation();
    };

    piece.validMoves!.move.forEach((toPos) => {
      const element = this.boardState[toPos]!.element;

      element.disabled = false;
      element.addEventListener(
        "click",
        () => {
          moveOperation(toPos);
        },
        { signal: this.hintController.signal },
      );

      this.interactables.push(
        createInteraction(element, () => {
          moveOperation(toPos, true);
        }),
      );

      element.classList.add("hint", "move");

      this.hints.push(toPos);
    });

    const initPopover = (element: HTMLButtonElement) => {
      element.popoverTargetElement = Chess.pawnPromotionPopover;
      element.popoverTargetAction = "toggle";

      this.currentPromotionPopover.push(element);

      if (this.pieceFacingDown === this.turn) {
        Chess.pawnPromotionPopover.style.top = "anchor(top)";
        Chess.pawnPromotionPopover.style.bottom = "unset";
        Chess.pawnPromotionPopover.style.setProperty(
          "--pawn-promotion-translate-direction",
          "-100%",
        );
        Chess.pawnPromotionPopover.style.flexDirection = "column";
      } else {
        Chess.pawnPromotionPopover.style.top = "unset";
        Chess.pawnPromotionPopover.style.bottom = "anchor(bottom)";
        Chess.pawnPromotionPopover.style.setProperty(
          "--pawn-promotion-translate-direction",
          "100%",
        );
        Chess.pawnPromotionPopover.style.flexDirection = "column-reverse";
      }
    };

    // Pawn promotion
    const promotionMovePos = (piece as Pawn).validMoves!.promote?.move;
    if (promotionMovePos) {
      const promotionOperation = async () => {
        this.pawnPromotionPopoverAnchor?.style.removeProperty("anchor-name");
        element.style.setProperty("anchor-name", "--promoteCell");
        this.pawnPromotionPopoverAnchor = element;

        await this.promotePawn("move", pos, promotionMovePos);
        this.postOperation();
      };

      const element = this.boardState[promotionMovePos]!.element;

      element.disabled = false;
      element.addEventListener("click", promotionOperation, {
        signal: this.hintController.signal,
      });

      this.interactables.push(
        createInteraction(element, () => {
          Chess.pawnPromotionPopover.showPopover();
          promotionOperation();
        }),
      );

      element.classList.add("hint", "promote");
      initPopover(element);
      this.hints.push(promotionMovePos);
    }

    // =================================
    // CAPTURE
    // =================================

    const defaultCaptureOperation = async (toPos: string, drag = false) => {
      await this.capturePiece(
        pos,
        {
          toPos,
        },
        drag,
      );
      this.postOperation();
    };

    // Default capture
    // If it's a pawn, return capture.capture else just return capture
    match(
      piece.name,
      {
        pawn: () => (piece as Pawn).validMoves!.capture.capture,
      },
      () => Trick<string[]>(piece.validMoves!.capture),
    ).forEach((toPos) => {
      const element = this.boardState[toPos]!.element;

      element.disabled = false;
      element.addEventListener("click", () => defaultCaptureOperation(toPos), {
        signal: this.hintController.signal,
      });

      this.interactables.push(
        createInteraction(element, () => {
          defaultCaptureOperation(toPos, true);
        }),
      );

      element.classList.add("hint", "capture");

      this.hints.push(toPos);
    });

    if (piece.name === "pawn") {
      // EnPassant capture
      const enPassantPos = (piece as Pawn).validMoves!.capture.enPassant;
      if (enPassantPos) {
        const enPassantCaptureOperation = async (drag = false) => {
          await this.capturePiece(
            pos,
            {
              toPos: enPassantPos[0],
              targetPos: enPassantPos[1],
            },
            drag,
          );
          this.postOperation();
        };
        const element = this.boardState[enPassantPos[0]]!.element;
        assert(element);

        element.disabled = false;
        element.addEventListener("click", () => enPassantCaptureOperation(), {
          signal: this.hintController.signal,
        });

        this.interactables.push(
          createInteraction(element, () => {
            enPassantCaptureOperation(true);
          }),
        );

        element.classList.add("hint", "capture");

        this.hints.push(enPassantPos[0]);
      }

      // Promote by capture
      const capturePromoteOperation = async (
        element: HTMLButtonElement,
        move: string,
      ) => {
        this.pawnPromotionPopoverAnchor?.style.removeProperty("anchor-name");
        element.style.setProperty("anchor-name", "--promoteCell");
        this.pawnPromotionPopoverAnchor = element;

        await this.promotePawn("capture", pos, move);
        this.postOperation();
      };

      (piece as Pawn).validMoves!.promote.capture.forEach((move) => {
        const element = this.boardState[move]!.element;
        element.disabled = false;

        element.addEventListener(
          "click",
          () => capturePromoteOperation(element, move),
          {
            signal: this.hintController.signal,
          },
        );

        this.interactables.push(
          createInteraction(element, () => {
            Chess.pawnPromotionPopover.showPopover();
            capturePromoteOperation(element, move);
          }),
        );

        element.classList.add("hint", "promote");

        initPopover(element);
        this.hints.push(move);
      });
    }

    // =====================================
    // CASTLE
    // =====================================

    if (
      piece.name === "king" &&
      (piece.validMoves as KingMoves).castle.length !== 0
    ) {
      const castlingOperation = async (
        kingNewPos: string,
        rookFormerPos: string,
        rookNewPos: string,
        drag = false,
      ) => {
        await this.castleKing(pos, kingNewPos, rookFormerPos, rookNewPos, drag);
        this.postOperation();
      };

      (piece.validMoves as KingMoves).castle.forEach(
        ([kingNewPos, rookFormerPos, rookNewPos]) => {
          const element = this.boardState[kingNewPos]!.element;

          element.disabled = false;
          element.addEventListener(
            "click",
            () => {
              castlingOperation(kingNewPos, rookFormerPos, rookNewPos);
            },
            { signal: this.hintController.signal },
          );

          this.interactables.push(
            createInteraction(element, () => {
              castlingOperation(kingNewPos, rookFormerPos, rookNewPos, true);
            }),
          );
          element.classList.add("hint", "move");

          this.hints.push(kingNewPos);
        },
      );
    }
  },

  hideHints() {
    this.currentHintPos = null;

    if (this.hints.length === 0) return;

    this.hintController.abort();

    this.currentPromotionPopover.forEach((elem) => {
      elem.popoverTargetElement = null;
      elem.popoverTargetAction = "";
    });
    this.currentPromotionPopover = [];

    this.hints.forEach((hintPos) => {
      const element = this.boardState[hintPos]!.element;

      element.disabled = true;
      element.classList.remove("hint", "move", "capture", "promote");
    });
    this.hints = [];

    this.interactables.forEach((interactable) => interactable.unset());
    this.interactables = [];
  },

  async movePiece(from, to, drag = false) {
    this.hideHints();

    const fromState = ChessState.boardState[from]!;

    if (fromState.pieceName === "king")
      this.boardState[Chess.getKingPos()]!.element.classList.remove(
        "hint",
        "check",
      );

    !drag &&
      (await new ChessAnimation("move", {
        fromPos: from,
        toPos: to,
      }).finished);

    const toState = ChessState.boardState[to]!;

    fromState.element.disabled = true;
    this.postMove(fromState, toState);
    fromState.piece!.pieceCallback(to);
    this.updateState("move", fromState, toState);

    match(this.turn, {
      white: () => this.whitePiecesPos,
      black: () => this.blackPiecesPos,
    })
      .add(to)
      .delete(from);

    this.lastOperation = "move-self";
  },

  async capturePiece(from, captureOptions, drag = false) {
    !drag && this.hideHints();

    const fromState = ChessState.boardState[from]!;
    const toState = ChessState.boardState[captureOptions.toPos]!;

    if (fromState.pieceName === "king")
      this.boardState[Chess.getKingPos()]!.element.classList.remove(
        "hint",
        "check",
      );

    const postMove = () => {
      this.updateCapturedElements(
        captureOptions.targetPos || captureOptions.toPos,
      );
      fromState.element.disabled = true;
      this.postMove(fromState, toState);
      fromState.piece!.pieceCallback(captureOptions.toPos);
      this.updateState("move", fromState, toState);
    };

    if (
      captureOptions.targetPos &&
      captureOptions.toPos !== captureOptions.targetPos
    ) {
      !drag &&
        (await new ChessAnimation(
          ["move", "remove"],
          [
            {
              fromPos: from,
              toPos: captureOptions.toPos,
            },
            { toPos: captureOptions.targetPos },
          ],
        ).finished);

      const targetState = this.boardState[captureOptions.targetPos]!;

      postMove();
      this.postRemove(targetState);
      this.updateState("remove", targetState);

      let startInd = this.turn === "black" ? 1 : 0;
      const piecePositions = [this.whitePiecesPos, this.blackPiecesPos];

      piecePositions[startInd++ % 2]!.add(captureOptions.toPos).delete(from);
      piecePositions[startInd % 2]!.delete(captureOptions.targetPos);
    } else {
      // Default capture
      !drag &&
        (await new ChessAnimation(
          ["move", "remove"],
          [
            {
              fromPos: from,
              toPos: captureOptions.toPos,
            },
            { toPos: captureOptions.toPos },
          ],
        ).finished);

      postMove();

      let startInd = this.turn === "black" ? 1 : 0;
      const piecePositions = [this.whitePiecesPos, this.blackPiecesPos];

      piecePositions[startInd++ % 2]!.add(captureOptions.toPos).delete(from);
      piecePositions[startInd % 2]!.delete(captureOptions.toPos);
    }

    this.lastOperation = "capture";
  },

  async promotePawn(operationType, fromPos, toPos) {
    const promoteTo = await getPawnPromotion();

    switch (operationType) {
      case "move":
        await this.movePiece(fromPos, toPos);
        break;
      case "capture":
        await this.capturePiece(fromPos, {
          toPos,
        });
    }

    const pieceInfo = this.boardState[toPos]!;

    const newImg = Chess.getImgPath(promoteTo + `-${this.turn[0]}`);

    pieceInfo.element.querySelector("img")!.src = newImg;
    pieceInfo.img = newImg;

    pieceInfo.pieceName = promoteTo as PieceType;
    if (promoteTo === "rook") {
      pieceInfo.pieceState = {
        hasMoved: true,
      };
    } else {
      delete pieceInfo.pieceState;
    }

    this.lastOperation = "promote";
  },

  async castleKing(
    kingCurrentPos,
    kingNewPos,
    rookCurrentPos,
    rookNewPos,
    drag = false,
  ) {
    this.hideHints();

    !drag &&
      (await new ChessAnimation(
        ["move", "move"],
        [
          { fromPos: kingCurrentPos, toPos: kingNewPos },
          { fromPos: rookCurrentPos, toPos: rookNewPos },
        ],
      ).finished);

    // update state
    // update pieces

    const kingFromInfo = ChessState.boardState[kingCurrentPos]!;
    const kingToInfo = ChessState.boardState[kingNewPos]!;

    const rookFromInfo = this.boardState[rookCurrentPos]!;
    const rookToInfo = this.boardState[rookNewPos]!;

    kingFromInfo.element.disabled = true;
    rookFromInfo.element.disabled = true;
    this.postMove(kingFromInfo, kingToInfo);
    this.postMove(rookFromInfo, rookToInfo);
    kingFromInfo.piece!.pieceCallback(kingNewPos);
    rookFromInfo.piece!.pieceCallback(rookNewPos);
    this.updateState("move", kingFromInfo, kingToInfo);
    this.updateState("move", rookFromInfo, rookToInfo);

    const piecePosSet = match(this.turn, {
      white: () => this.whitePiecesPos,
      black: () => this.blackPiecesPos,
    });

    piecePosSet.add(kingNewPos).add(rookNewPos).delete(kingCurrentPos);
    piecePosSet.delete(rookCurrentPos);

    this.lastOperation = "castle";
  },

  postMove(fromInfo, toInfo) {
    const fromImg = fromInfo.element.querySelector("img")!;
    const toImg = toInfo.element.querySelector("img")!;

    fromImg.style.translate = "0 0";
    toImg.style.translate = "0 0";

    toImg.remove();
    toInfo.element!.appendChild(fromImg.cloneNode());
    fromImg.remove();
    fromInfo.element!.appendChild(emptyImage.cloneNode());
  },

  postRemove(atInfo) {
    const atImg = atInfo.element.querySelector("img")!;

    atImg.remove();
    atInfo.element.appendChild(emptyImage.cloneNode());
  },

  detectCheck() {
    // Create new piece classes for each class
    // calculate the valid moves and if the king
    // is in, he is in check. Calculate the path and
    // append it to the allowedPositions set.

    this.allowedPositions.clear();
    this.kingInCheck = null;

    const kingPos = Chess.getKingPos();

    this.boardState[kingPos]?.element.classList.remove("hint", "check");

    for (const pos of match(this.turn, {
      white: () => this.whitePiecesPos,
      black: () => this.blackPiecesPos,
    })) {
      // This code worked for a long time
      // but is also probably the cause of a bug.
      // It has been refactored but if any problem
      // ensues, uncommenting it might help
      //
      // if (this.allowedPositions.size > 0) {
      //   this.allowedPositions.clear();
      //   break;
      // }

      if (pos === kingPos) continue;
      const pieceInfo = this.boardState[pos]!;
      assert(pieceInfo.pieceName);

      // if (pieceInfo.pieceName === "pawn") debugger;

      // In case, pieceClass is a Pawn, don't set
      // enpassant is set to false
      const pieceClass = new this.pieceClass[pieceInfo.pieceName!](
        pos,
        undefined,
        undefined,
        true,
      );
      pieceClass.calculateValidMoves();

      if (
        match(
          pieceClass.name,
          {
            pawn: () => {
              const pawn = pieceClass.validMoves as PawnMoves;
              return pawn.capture.capture.concat(pawn.promote.capture);
            },
          },
          () => (pieceClass.validMoves as PieceMoves).capture,
        ).includes(Chess.getOppKingPos())
      ) {
        this.kingInCheck = Chess.getOppPieceColor();
        const allowedPositions = match(
          pieceClass.name,
          {
            knight: () => [pos],
            pawn: () => [pos],
          },
          () => this.calculateAllowedPositions(pos, Chess.getOppKingPos()),
        );

        // This is the refactored code. It should work well,
        // however, if any bug ensues, comment it and
        // uncomment the code above.
        if (allowedPositions.length > 0 && this.allowedPositions.size > 0) {
          this.allowedPositions.clear();
          break;
        }

        allowedPositions.forEach((allowedPos) => {
          this.allowedPositions.add(allowedPos);
        });
      }
    }

    this.markKingAsChecked();
  },

  markKingAsChecked() {
    if (!this.kingInCheck) return;

    this.lastOperation = "move-check";
    this.boardState[Chess.getOppKingPos()]!.element.classList.add(
      "hint",
      "check",
    );
  },

  calculateAllowedPositions([ltr, ind], destination): string[] {
    const allowedPositions = [ltr! + ind!];

    // If letter and number is different, then it's diagonal
    // else it's vertical or horizontal is letter or the number
    // is consistent respectfully

    const [destinationLtr, destinationInd] = destination;

    const posLtrInd = Chess.rankNotation.indexOf(ltr!),
      posNumInd = Chess.fileNotation.indexOf(ind!),
      destinationLtrInd = Chess.rankNotation.indexOf(destinationLtr!),
      destinationNumInd = Chess.fileNotation.indexOf(destinationInd!);

    const ltrOffset =
        posLtrInd === destinationLtrInd
          ? 0
          : posLtrInd > destinationLtrInd
            ? -1
            : 1,
      numOffset =
        posNumInd === destinationNumInd
          ? 0
          : posNumInd > destinationNumInd
            ? -1
            : 1;

    const destinationNumeric = Chess.convertAlphaToNumericPos(
      destinationLtr! + destinationInd!,
    );

    for (let i = 1; true; i++) {
      const newPos = Chess.offsetPosition(ltr! + ind!, [
        i * ltrOffset,
        i * numOffset,
      ]);
      if (Chess.convertAlphaToNumericPos(newPos) === destinationNumeric) break;
      allowedPositions.push(newPos);
    }

    return allowedPositions;
  },

  detectCheckAndStaleMate() {
    for (const pos of match(ChessState.turn, {
      white: () => this.whitePiecesPos,
      black: () => this.blackPiecesPos,
    })) {
      const pieceInfo = this.boardState[pos]!;
      assert(pieceInfo.piece);

      pieceInfo.piece!.calculateValidMoves();

      if (pieceInfo.piece!.hasValidMove) return;
    }

    if (this.kingInCheck) {
      this.isCheckMate = true;
    } else {
      this.isStalemate = true;
    }
  },

  postOperation() {
    this.detectCheck();
    this.switchTurn();
  },

  updateState(operationType, fromState, toState) {
    switch (operationType) {
      case "move":
        assert(fromState);
        assert(toState);

        toState!.pieceName = fromState!.pieceName;
        toState!.pieceColor = fromState!.pieceColor;
        toState!.img = fromState!.img;
        toState!.pieceState = fromState!.pieceState;

        delete fromState!.pieceName;
        delete fromState!.pieceColor;
        delete fromState!.img;
        delete fromState!.piece;
        delete fromState!.pieceState;
        break;
      case "remove":
        assert(fromState);
        delete fromState!.piece;
        delete fromState!.pieceName;
        delete fromState!.pieceColor;
        delete fromState!.pieceState;
        delete fromState!.img;
        break;
    }
  },

  updateCapturedElements(capturePos) {
    const pieceName = this.boardState[capturePos]!.pieceName!;
    assert(pieceName);

    const capturedPiece = new Image();
    capturedPiece.src = Chess.getImgPath(
      `${pieceName}-${Chess.getOppPieceColor()[0]}`,
    );
    capturedPiece.draggable = false;

    Chess.capturedPieces[this.turn][
      pieceName === "queen"
        ? pieceName
        : Trick<keyof CapturedPieces[keyof CapturedPieces]>(pieceName + "s")
    ].appendChild(capturedPiece);
  },

  async switchTurn() {
    this.removeEvents();
    this.turn = this.turn === "white" ? "black" : "white";

    if (userSettings.rotateBoard) {
      this.pieceFacingDown = this.turn;
    }

    this.addEvents();
    this.setInterrogatedPieces();
    this.detectCheckAndStaleMate();
    if (this.lastOperation) playSound(this.lastOperation);
    await new Promise((resolve) => setTimeout(resolve, 500));

    if (this.isCheckMate || this.isStalemate) {
      this.removeEvents();
      playSound("game-end");
      this.detectResult();
    } else userSettings.rotateBoard && this.rotateBoard();

    ChessAnimation.isAnimating = false;
  },

  detectResult() {
    if (this.isCheckMate) {
      declareResult({
        winner: Chess.getOppPieceColor(),
        reason: "by checkmate",
      });
    } else if (this.isStalemate) {
      declareResult({
        reason: "by stalemate",
      });
    }
  },

  // Pieces that whose moves are bounded
  // because moving to a certain position
  // will put the king in check. This is
  // done to satisfy the rule of online chess that
  // is, players can't put their own king in check.
  setInterrogatedPieces() {
    this.interrogatedPiecesTable = {};

    const kingPos = Chess.getKingPos();

    const queen = new Queen(kingPos);
    queen.calculateMoves();

    for (const posArr of queen.moves!) {
      let pieceUnderInterrogation: string | null = null;
      let noEnPassant = false;

      const getInterrogatedPath = (pos: string) =>
        noEnPassant
          ? [...this.calculateAllowedPositions(pos, kingPos), Pawn.noEnPassant]
          : this.calculateAllowedPositions(pos, kingPos);

      for (const pos of posArr) {
        const piece = this.boardState[pos]!;

        if (!piece.pieceName) continue;

        if (piece!.pieceColor === this.turn) {
          if (pieceUnderInterrogation) break;
          pieceUnderInterrogation = pos;
          continue;
        }

        if (!pieceUnderInterrogation) {
          if (piece!.pieceName !== "pawn") break;
          if (!Pawn.isEnPassantValid(pos, false)) break;

          noEnPassant = true;
          continue;
        }

        switch (piece!.pieceName) {
          // Kings and knights are no threat
          case "pawn":
            if (Pawn.isEnPassantValid(pos, false)) {
              noEnPassant = true;
              continue;
            }
            break;
          case "queen":
            this.interrogatedPiecesTable[pieceUnderInterrogation!] = new Set(
              getInterrogatedPath(pos),
            );
            break;
          case "bishop":
          case "rook":
            if (
              Math.abs(
                Chess.rankNotation.indexOf(pos[0]!) -
                  Chess.rankNotation.indexOf(pieceUnderInterrogation![0]!),
              ) ===
              Math.abs(
                Chess.fileNotation.indexOf(pos[1]!) -
                  Chess.fileNotation.indexOf(pieceUnderInterrogation![1]!),
              )
            ) {
              if (piece!.pieceName === "bishop")
                this.interrogatedPiecesTable[pieceUnderInterrogation!] =
                  new Set(getInterrogatedPath(pos));

              break;
            }
            if (piece!.pieceName === "rook")
              this.interrogatedPiecesTable[pieceUnderInterrogation!] = new Set(
                getInterrogatedPath(pos),
              );
        }

        break;
      }
    }
  },

  rotateBoard() {
    this.pieceFacingDown === "white"
      ? Board.playArea.classList.remove("rotate")
      : Board.playArea.classList.add("rotate");
  },
};

export default ChessState;
