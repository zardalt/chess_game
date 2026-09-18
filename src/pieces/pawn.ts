import ChessAnimation from "../animation.js";
import Chess, { PawnMoves, PawnState, PieceType } from "../chess.js";
import ChessState from "../chess_state.js";
import { assert, match } from "../utils.js";
import Piece from "./pieces.js";

export default class Pawn extends Piece<PawnMoves> {
  readonly name: PieceType = "pawn";
  captureMoves: string[] = [];
  moves: string[] | null = null;
  ignoreKingPos;

  static readonly noEnPassant = "nep";

  constructor(
    position: string,
    signal?: AbortSignal,
    ignoreKingPos?: string,
    skip: boolean = false,
  ) {
    super(position, signal);
    this.ignoreKingPos = ignoreKingPos;

    if (!ignoreKingPos && !skip) {
      (
        ChessState.boardState[position]!.pieceState as PawnState
      ).enPassantLiable = false;
    }
  }

  canPromote(pos: string): boolean {
    switch (ChessState.turn) {
      case "black":
        if (pos[1] === "8") {
          return true;
        }
      case "white":
        if (pos[1] === "1") {
          return true;
        }
    }

    return false;
  }

  calculateMoves() {
    if (this.moves) return;

    const posObj = ChessState.boardState[this.position]!;

    /*
     * Pawns move forward once if they have moved before
     * Pawns move forward twice if they haven't moved before
     * Pawns can move diagonally to capture a piece
     */

    this.moves = [];

    this.moves.push(
      ...match(
        ChessState.turn,
        {
          white: () => [Chess.offsetPosition(this.position, [0, -1])],
          black: () => [Chess.offsetPosition(this.position, [0, 1])],
        },
        () => [],
      ),
    );

    const pawnHasMoved = this.ignoreKingPos
      ? true
      : (posObj.pieceState as PawnState).hasMoved;
    if (!pawnHasMoved) {
      try {
        this.moves.push(
          ...match(
            ChessState.turn,
            {
              white: () => [Chess.offsetPosition(this.position, [0, -2])],
              black: () => [Chess.offsetPosition(this.position, [0, 2])],
            },
            () => [],
          ),
        );
      } catch {}
    }

    // Left Diagonal
    try {
      this.captureMoves.push(
        match(ChessState.turn, {
          white: () => Chess.offsetPosition(this.position, [-1, -1]),
          black: () => Chess.offsetPosition(this.position, [1, 1]),
        }),
      );
    } catch {}

    // Right Diagonal
    try {
      this.captureMoves.push(
        match(ChessState.turn, {
          white: () => Chess.offsetPosition(this.position, [1, -1]),
          black: () => Chess.offsetPosition(this.position, [-1, 1]),
        }),
      );
    } catch {}
  }

  calculateValidMoves(): void {
    if (this.validMoves) return;

    if (!this.moves) this.calculateMoves();

    this.validMoves = {
      move: [],
      capture: {
        capture: [],
      },
      promote: {
        capture: [],
      },
    };

    /*
     * If there's no piece in it's way, the pawn can move forward
     * unless it's a diagonal where the pawn can capture if the color is opposite of it's own
     */

    const ownKingInCheck = this.ignoreKingPos
      ? false
      : ChessState.kingInCheck === ChessState.turn;
    if (ownKingInCheck && ChessState.allowedPositions.size === 0) return;

    const interPiece = ChessState.interrogatedPiecesTable[this.position];

    const moveIsNotValid = (pos: string) =>
      (ownKingInCheck && !ChessState.allowedPositions.has(pos)) ||
      (interPiece && !interPiece.has(Pawn.noEnPassant) && !interPiece.has(pos));

    this.captureMoves.forEach((pos) => {
      // Check for capturing first before enpassant
      if (ChessState.boardState[pos]!.pieceColor === Chess.getOppPieceColor()) {
        if (!this.ignoreKingPos && this.canPromote(pos)) {
          if (moveIsNotValid(pos)) return;

          this.validMoves?.promote.capture.push(pos);
          this.hasValidMove = true;
          return;
        }

        if (moveIsNotValid(pos)) return;
        this.validMoves?.capture.capture.push(pos);
        this.hasValidMove = true;
        return;
      } else {
        // Don't run this if this function was called to validate
        // a possible king move

        if (this.validMoves?.capture.enPassant || this.ignoreKingPos) return;
        try {
          const enPassantPos = match(ChessState.turn, {
            white: () => Chess.offsetPosition(pos, [0, 1]),
            black: () => Chess.offsetPosition(pos, [0, -1]),
          });

          if (
            (ChessState.boardState[enPassantPos]!.pieceState as PawnState)
              .enPassantLiable
          ) {
            if (
              (ownKingInCheck && !ChessState.allowedPositions.has(pos)) ||
              (interPiece && interPiece.has(Pawn.noEnPassant))
            )
              return;
            this.validMoves!.capture.enPassant = [pos, enPassantPos];
            this.hasValidMove = true;
          }
        } catch {}
      }
    });

    if (this.ignoreKingPos) return;

    for (const pos of this.moves!) {
      if (ChessState.boardState[pos]!.pieceName) break;

      if (this.canPromote(pos)) {
        if (moveIsNotValid(pos)) continue;

        this.validMoves.promote.move = pos;
        this.hasValidMove = true;
        continue;
      }

      if (moveIsNotValid(pos)) continue;

      this.validMoves.move.push(pos);
      this.hasValidMove = true;
    }
  }

  addEventListeners() {
    assert(this.signal);

    ChessState.boardState[this.position]?.element.addEventListener(
      "click",
      () => {
        if (ChessAnimation.isAnimating) return;
        this.calculateValidMoves();

        if (ChessState.currentHintPos === this.position) ChessState.hideHints();
        else ChessState.showHints(this.position);
      },
      {
        signal: this.signal!,
      },
    );
  }

  static isEnPassantValid(pos: string, own: boolean): boolean {
    // For an enpassant to be valid two criterions must be
    // satisfied:

    // 1. The pieces involved must be on the cell with a file
    // number of 4 is it is white and 5 if it is black.
    if (
      match(ChessState.turn, {
        white: () => "4",
        black: () => "5",
      }) !== pos[1]
    )
      return false;

    // 2. The pawns involved in the enpassant must be right
    // beside each other

    let left: string | undefined = undefined,
      right: string | undefined = undefined;

    try {
      left = Chess.offsetPosition(pos, [1, 0]);
    } catch {}

    try {
      right = Chess.offsetPosition(pos, [-1, 0]);
    } catch {}

    const posRankIndex = Chess.rankNotation.indexOf(pos[0]!);

    // Confirms there is a pawn of the opposite color
    // beside it
    const validate = (side: string | undefined): boolean => {
      if (!side) return false;

      if (Math.abs(posRankIndex - Chess.rankNotation.indexOf(side[0]!)) !== 1)
        return false;

      const state = ChessState.boardState[side]!;

      if (
        state.pieceName !== "pawn" ||
        state.pieceColor !== (own ? Chess.getOppPieceColor() : ChessState.turn)
      )
        return false;

      return own
        ? !!(state.pieceState as PawnState).enPassantLiable
        : !!(ChessState.boardState[pos]!.pieceState as PawnState)
            .enPassantLiable;
    };

    return validate(left) || validate(right);
  }

  pieceCallback(to: string) {
    const fromState = ChessState.boardState[this.position]!
      .pieceState! as PawnState;

    if (
      !fromState.hasMoved &&
      this.position[0] === to[0] &&
      Math.abs(Number(this.position[1]) - Number(to[1])) === 2
    ) {
      fromState.enPassantLiable = true;
    } else {
      fromState.enPassantLiable = false;
    }

    fromState.hasMoved = true;
  }
}
