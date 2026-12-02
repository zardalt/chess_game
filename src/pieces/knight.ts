import Chess, { PieceMoves, PieceType } from "../chess.js";
import ChessState from "../chess_state.js";
import Piece from "./pieces.js";

export default class Knight extends Piece<PieceMoves> {
  name: PieceType = "knight";
  moves: string[] | null = null;
  ignoreKingPos: string | undefined = undefined;

  constructor(position: string, signal?: AbortSignal, ignoreKingPos?: string) {
    super(position, signal);
    this.ignoreKingPos = ignoreKingPos;
  }

  calculateMoves() {
    if (this.moves) return;

    // A knight moves in an L style around all directions
    // He has 8 maximum positions
    // Whether white or black, algorithm is the same

    this.moves = [];

    try {
      this.moves.push(Chess.offsetPosition(this.position, [1, -2]));
    } catch {}

    try {
      this.moves.push(Chess.offsetPosition(this.position, [-1, -2]));
    } catch {}

    try {
      this.moves.push(Chess.offsetPosition(this.position, [-2, -1]));
    } catch {}

    try {
      this.moves.push(Chess.offsetPosition(this.position, [-2, 1]));
    } catch {}

    try {
      this.moves.push(Chess.offsetPosition(this.position, [-1, 2]));
    } catch {}

    try {
      this.moves.push(Chess.offsetPosition(this.position, [1, 2]));
    } catch {}

    try {
      this.moves.push(Chess.offsetPosition(this.position, [2, 1]));
    } catch {}

    try {
      this.moves.push(Chess.offsetPosition(this.position, [2, -1]));
    } catch {}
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

    this.moves!.forEach((pos) => {
      const info = ChessState.boardState[pos]!;

      if (!info.pieceName) {
        if (moveIsNotValid(pos)) return;

        this.validMoves!.move.push(pos);
        this.hasValidMove = true;
        return;
      }

      if (info.pieceColor === Chess.getOppPieceColor()) {
        if (moveIsNotValid(pos)) return;

        this.validMoves!.capture.push(pos);
        this.hasValidMove = true;
      }
    });
  }

  pieceCallback(_: string): void {}
}
