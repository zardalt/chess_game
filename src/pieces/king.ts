import Chess, { KingMoves, KingState, PawnMoves, PieceType } from "../chess.js";
import ChessState from "../chess_state.js";
import Piece from "./pieces.js";
import { match, Trick } from "../utils.js";

export default class King extends Piece<KingMoves> {
  name: PieceType = "king";
  moves: string[] | null = null;
  ignoreKingPos;

  constructor(position: string, signal?: AbortSignal, ignoreKingPos?: string) {
    super(position, signal);
    this.ignoreKingPos = ignoreKingPos;
  }

  calculateMoves(): void {
    if (this.moves) return;

    this.moves = [];

    try {
      this.moves.push(Chess.offsetPosition(this.position, [0, -1]));
    } catch {}

    try {
      this.moves.push(Chess.offsetPosition(this.position, [0, 1]));
    } catch {}

    try {
      this.moves.push(Chess.offsetPosition(this.position, [-1, 0]));
    } catch {}

    try {
      this.moves.push(Chess.offsetPosition(this.position, [1, 0]));
    } catch {}

    try {
      this.moves.push(Chess.offsetPosition(this.position, [1, -1]));
    } catch {}

    try {
      this.moves.push(Chess.offsetPosition(this.position, [1, 1]));
    } catch {}

    try {
      this.moves.push(Chess.offsetPosition(this.position, [-1, -1]));
    } catch {}

    try {
      this.moves.push(Chess.offsetPosition(this.position, [-1, 1]));
    } catch {}
  }

  calculateValidMoves(): void {
    if (this.validMoves) return;
    if (!this.moves) this.calculateMoves();

    this.validMoves = {
      move: [],
      capture: [],
      castle: [],
    };

    // For each move the king can make, ensure that it doesn't put
    // him in a check position.

    for (const pos of this.moves!) {
      const { pieceName, pieceColor } = ChessState.boardState[pos]!;

      if (!pieceName) {
        if (!this.ignoreKingPos && !this.validatePossibleKingMove(pos))
          continue;
        this.validMoves.move.push(pos);
        this.hasValidMove = true;
      } else if (pieceColor === Chess.getOppPieceColor()) {
        if (!this.ignoreKingPos && !this.validatePossibleKingMove(pos))
          continue;
        this.validMoves.capture.push(pos);
        this.hasValidMove = true;
      }
    }

    if (this.ignoreKingPos) return;
    // Validate castle

    if (ChessState.boardState[this.position]!.pieceState?.hasMoved) return;

    switch (ChessState.turn) {
      case "black":
        // Queenside
        const queenSideRook = ChessState.boardState["a1"]!;
        if (
          queenSideRook.pieceName === "rook" &&
          !queenSideRook.pieceState?.hasMoved
        ) {
          if (
            !["b1", "c1", "d1"]
              .map((pos) => !!ChessState.boardState[pos]?.pieceName)
              .some((exists) => exists)
          ) {
            this.validMoves.castle.push(["c1", "a1", "d1"]);
          }
        }
        // Kingside
        const kingSideRook = ChessState.boardState["h1"]!;
        if (
          kingSideRook.pieceName === "rook" &&
          !kingSideRook.pieceState?.hasMoved
        ) {
          if (
            !["f1", "g1"]
              .map((pos) => !!ChessState.boardState[pos]?.pieceName)
              .some((exists) => exists)
          ) {
            this.validMoves.castle.push(["g1", "h1", "f1"]);
          }
        }
        break;
      case "white":
        // Queenside
        const queenSideRook2 = ChessState.boardState["a8"]!;
        if (
          queenSideRook2.pieceName === "rook" &&
          !queenSideRook2.pieceState?.hasMoved
        ) {
          if (
            !["b8", "c8", "d8"]
              .map((pos) => !!ChessState.boardState[pos]?.pieceName)
              .some((exists) => exists)
          ) {
            this.validMoves.castle.push(["c8", "a8", "d8"]);
          }
        }
        // Kingside
        const kingSideRook2 = ChessState.boardState["h8"]!;
        if (
          kingSideRook2.pieceName === "rook" &&
          !kingSideRook2.pieceState?.hasMoved
        ) {
          if (
            !["f8", "g8"]
              .map((pos) => !!ChessState.boardState[pos]?.pieceName)
              .some((exists) => exists)
          ) {
            this.validMoves.castle.push(["g8", "h8", "f8"]);
          }
        }
    }
  }

  validatePossibleKingMove(pos: string): boolean {
    // Act like a rook, bishop, pawn and a knight is in that position.
    // Get the capture moves and check whether it is that piece you're
    // acting as.

    const actAsPiece = (
      pieceType: PieceType,
      watchOutFor: PieceType[],
    ): boolean => {
      const pieceClass = new ChessState.pieceClass[pieceType](
        pos,
        undefined,
        this.position,
        true,
      );
      pieceClass.calculateValidMoves();

      for (const pos of match(
        pieceType,
        {
          pawn: () => (pieceClass.validMoves as PawnMoves).capture.capture,
        },
        Trick<string[]>(pieceClass.validMoves!.capture),
      )) {
        const pieceName = ChessState.boardState[pos]!.pieceName!;
        if (watchOutFor.includes(pieceName)) return false;
      }

      return true;
    };

    return (
      actAsPiece("rook", ["rook", "queen"]) &&
      actAsPiece("bishop", ["bishop", "queen"]) &&
      actAsPiece("pawn", ["pawn"]) &&
      actAsPiece("king", ["king"])
    );
  }

  pieceCallback(to: string): void {
    (ChessState.boardState[this.position]!.pieceState as KingState).hasMoved =
      true;

    if (ChessState.turn === "black") {
      ChessState.boardState[ChessState.blackKingPos]?.element.classList.remove(
        "hint",
        "check",
      );
      ChessState.blackKingPos = to;
    } else {
      ChessState.whiteKingPos = to;
    }
  }
}
