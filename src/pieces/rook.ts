import Chess, { PieceMoves, PieceType, RookState } from "../chess.js";
import ChessState from "../chess_state.js";
import Piece from "./pieces.js";

export default class Rook extends Piece<PieceMoves> {
  name = "rook" as PieceType;
  moves: string[][] | null = null;
  ignoreKingPos: string | undefined = undefined;

  constructor(position: string, signal?: AbortSignal, ignoreKingPos?: string) {
    super(position, signal);
    this.ignoreKingPos = ignoreKingPos;
  }

  calculateMoves(): void {
    if (this.moves) return;

    this.moves = [[], [], [], []];

    // Rook can move in the 4 cardinal directions
    // North
    // West
    // South
    // East

    this.calculate(0, -1);
    this.calculate(0, 1);
    this.calculate(1, 0);
    this.calculate(-1, 0);
  }

  calculateValidMoves(): void {
    if (this.validMoves) return;

    if (!this.moves) this.calculateMoves();

    this.validMoves = {
      move: [],
      capture: [],
    };

    const ownKingInCheck = this.ignoreKingPos
      ? false
      : ChessState.kingInCheck === ChessState.turn;
    if (ownKingInCheck && ChessState.allowedPositions.size === 0) return;

    const interPiece = ChessState.interrogatedPiecesTable[this.position];

    const moveIsNotValid = (pos: string) =>
      (ownKingInCheck && !ChessState.allowedPositions.has(pos)) ||
      (interPiece && !interPiece.has(pos));

    for (const moveArr of this.moves!) {
      for (const move of moveArr) {
        if (move === this.ignoreKingPos) continue;

        const piece = ChessState.boardState[move]!;

        if (piece.pieceColor === ChessState.turn) break;

        if (piece.pieceColor === Chess.getOppPieceColor()) {
          if (moveIsNotValid(move)) break;
          this.validMoves.capture.push(move);
          this.hasValidMove = true;
          break;
        }

        if (!piece.pieceName) {
          if (moveIsNotValid(move)) continue;
          this.validMoves.move.push(move);
          this.hasValidMove = true;
          continue;
        }
      }
    }
  }

  pieceCallback(_: string): void {
    const fromState = ChessState.boardState[this.position]!
      .pieceState! as RookState;

    fromState.hasMoved = true;
  }
}
