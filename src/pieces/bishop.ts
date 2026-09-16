import Piece from "./pieces.js";
import Chess, { PieceMoves, PieceType } from "../chess.js";
import ChessState from "../chess_state.js";

export default class Bishop extends Piece<PieceMoves> {
  name: PieceType = "bishop";
  moves: string[][] | null = null;
  ignoreKingPos;

  constructor(position: string, signal?: AbortSignal, ignoreKingPos?: string) {
    super(position, signal);
    this.ignoreKingPos = ignoreKingPos;
  }

  calculateMoves(): void {
    // Bishop moves diagonally in four directions
    // These are his movement formulas:
    // Number increases, letter increases
    // Number decreases, letter increases
    // Number increases, letter decreases
    // Number decreases, letter decreases

    if (this.moves) return;

    this.moves = [[], [], [], []];

    this.calculate(1, 1);
    this.calculate(1, -1);
    this.calculate(-1, 1);
    this.calculate(-1, -1);
  }

  calculateValidMoves(): void {
    if (this.validMoves) return;

    if (!this.moves) this.calculateMoves();

    this.validMoves = {
      move: [],
      capture: [],
    };

    // If king is in check and there are no allowed positions, don't bother calculating
    // valid moves

    const ownKingInCheck = this.ignoreKingPos
      ? false
      : ChessState.kingInCheck === ChessState.turn;
    if (ownKingInCheck && ChessState.allowedPositions.size === 0) return;

    const interPiece = ChessState.interrogatedPiecesTable[this.position];

    const moveIsNotValid = (movePos: string) => {
      return (
        (ownKingInCheck && !ChessState.allowedPositions.has(movePos)) ||
        (interPiece && !interPiece.has(movePos))
      );
    };

    for (const moves of this.moves!) {
      for (const movePos of moves) {
        if (movePos === this.ignoreKingPos) continue;
        const pieceInfo = ChessState.boardState[movePos]!;

        if (!pieceInfo.pieceName) {
          if (moveIsNotValid(movePos)) continue;
          this.validMoves.move.push(movePos);
          this.hasValidMove = true;
          continue;
        }

        if (pieceInfo.pieceColor === Chess.getOppPieceColor()) {
          if (moveIsNotValid(movePos)) break;
          this.validMoves.capture.push(movePos);
          this.hasValidMove = true;
        }

        break;
      }
    }
  }

  pieceCallback(_: string): void {}
}
