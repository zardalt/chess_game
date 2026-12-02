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

    // For castling to be valid:
    // the king must not have previously moved
    // the king must not be in check
    // The king must not pass through or land on
    //  a square that is attacked by the enemy

    if (
      ChessState.boardState[this.position]!.pieceState?.hasMoved ||
      ChessState.kingInCheck === ChessState.turn
    )
      return;

    // [rookPos, squaresThatShouldBeEmpty, [kingsNewPos, rooksCurrPos, rooksNewPos]]
    type CastleInfo = [string, string[], [string, string, string]];
    const queenSideRook: CastleInfo = match(ChessState.turn, {
        white: () => ["a1", ["b1", "c1", "d1"], ["c1", "a1", "d1"]],
        black: () => ["a8", ["b8", "c8", "d8"], ["c8", "a8", "d8"]],
      }),
      kingSideRook: CastleInfo = match(ChessState.turn, {
        white: () => ["h1", ["f1", "g1"], ["g1", "h1", "f1"]],
        black: () => ["h8", ["f8", "g8"], ["g8", "h8", "f8"]],
      });

    const setCastle = (castleInfo: CastleInfo) => {
      const sideRook = ChessState.boardState[castleInfo[0]]!;
      if (sideRook.pieceName !== "rook" || sideRook?.pieceState?.hasMoved)
        return;

      if (
        castleInfo[1]
          .map((pos) => !!ChessState.boardState[pos]?.pieceName)
          .some((exists) => exists)
      )
        return;

      // The kingsNewPos and the RooksNewPos must not be under attack
      // These positions are where the king passes through and where
      // he lands at
      if (
        [castleInfo[2][0], castleInfo[2][2]].some(
          (pos) => !this.validatePossibleKingMove(pos),
        )
      )
        return;

      this.validMoves?.castle.push(castleInfo[2]);
    };

    setCastle(queenSideRook);
    setCastle(kingSideRook);
  }

  validatePossibleKingMove(pos: string): boolean {
    // Act like a rook, bishop, pawn and a knight is in that position.
    // Get the capture moves and check whether it is that piece you're
    // acting as.

    const actAsPiece = (
      pieceType: PieceType,
      watchOutFor: PieceType[],
    ): boolean => {
      // If a pawn is on a promotion zone, offsetPosition throws
      // an error. This can be prevented by short circuiting
      // if that criteria is met

      if (
        pieceType === "pawn" &&
        pos[1] ===
          match(ChessState.turn, {
            white: () => "8",
            black: () => "1",
          })
      ) {
        return true;
      }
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
        () => Trick(pieceClass.validMoves!.capture),
      )) {
        const pieceName = ChessState.boardState[pos]!.pieceName!;
        if (watchOutFor.includes(pieceName)) return false;
      }

      return true;
    };

    return (
      actAsPiece("rook", ["rook", "queen"]) &&
      actAsPiece("bishop", ["bishop", "queen"]) &&
      actAsPiece("knight", ["knight"]) &&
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
