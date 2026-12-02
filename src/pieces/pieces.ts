import ChessAnimation from "../animation.js";
import Chess, { PieceType } from "../chess.js";
import ChessState from "../chess_state.js";
import { assert, match, playSound } from "../utils.js";
import "../../node_modules/@interactjs/auto-start/index.js";
import "../../node_modules/@interactjs/actions/drag/index.js";
import "../../node_modules/@interactjs/dev-tools/index.js";
import interact from "../../node_modules/@interactjs/interact/index.js";

type OffsetNumbers = -1 | 0 | 1;

/**
 * This is the base class for all chess pieces. It accepts a type
 * T which describes the validMoves object structure.
 *
 * @class
 * @constructor
 * @abstract
 * @param {string} position - This is the position of the piece i.e
 * which cell it currently is on or it's assumed to be on
 * @param {AbortSignal | undefined} signal - This is used when to remove
 * event listeners from all the elements holding all the pieces of a
 * certain color when it's time to switch turns
 */
export default abstract class Piece<T> {
  /**
   * This is the name of the chess piece extending this class
   *
   * @type {PieceType}
   * @readonly
   */
  abstract readonly name: PieceType;
  /**
   * Calculates the movement a piece can make with the only rule
   * being that it is within the boundaries of the chess board.
   * This means a cell is still registered as a move even though
   * it is occupied
   *
   * @property
   */
  abstract calculateMoves(): void;
  /**
   * Calculates the valid moves from the moves previously calculated.
   * If moves aren't already calculated, it calls the
   * Piece.calculateMoves function. From the moves property in the
   * class, it selects only the moves that follow a set of rules that
   * is specific to the piece type. It then categorizes the valid
   * moves into a defined object structure. E.g {
   *   move: [validMove, validMove, ...],
   *   capture: [validMove, validMove]
   * }. The validMoves property is now defined with this structure
   *
   * If validMoves are already calculated, it doesn't bother
   * recalculating
   *
   * @property
   */
  abstract calculateValidMoves(): void;
  /**
   * This function is meant to run after a piece has moved. It is
   * generally meant to update the state of the piece e.g update the
   * hasMoved state for pawns, rooks and kings
   *
   * @property
   * @param {string} to - The position the piece is moving to
   */
  abstract pieceCallback(to: string): void;

  /**
   * This is true if a validMove was found when the calculateValidMoves
   * function was called. It is mainly used to detect stalemate
   *
   * @property {boolean}
   * @default false
   */
  hasValidMove = false;
  /**
   * This is used when to remove event listeners from all the elements
   * holding all the pieces of a certain color when it's time to switch
   * turns
   *
   * @property {AbortSignal | undefined}
   */
  signal;
  /**
   * This is the position of the piece i.e which cell it currently is on
   * or it's assumed to be on
   *
   * @property {string}
   */
  position;
  /**
   * This object represents the valid cells this piece can move to. It is
   * divided into actions like move and capture as well as promote for pawns
   *
   * @property {T | null}
   * @default null
   */
  validMoves: T | null = null;
  /**
   * This index represents the index of the array the calculate function should
   * append elements to
   *
   * @property {number}
   * @default 0
   */
  calculateIndex = 0;
  /**
   * This is almost always an array of arrays representing the positions the pieces
   * can move to even the illegal ones
   *
   * @property {any}
   * @default null
   */
  moves: any = null;

  constructor(position: string, signal?: AbortSignal) {
    this.signal = signal;
    this.position = position;
  }

  /**
   * This function gets makes a piece interactive by adding click event
   * listeners to it. It also uses interact to add drag and drop
   * functionalities
   */
  addEventListeners() {
    assert(this.signal);

    const element = ChessState.boardState[this.position]!.element;

    let didDrag = false;

    element.addEventListener(
      "click",
      () => {
        if (ChessAnimation.isAnimating) return;
        this.calculateValidMoves();

        if (didDrag) {
          didDrag = false;
          return;
        }

        playSound("click");
        if (ChessState.currentHintPos === this.position) ChessState.hideHints();
        else ChessState.showHints(this.position);
      },
      {
        signal: this.signal!,
      },
    );

    const image = element.querySelector("img")!;
    const position = { x: 0, y: 0 };
    const positionUpdateFunc = match(ChessState.pieceFacingDown, {
      white: () => {
        return (event: { dx: number; dy: number }) => {
          position.x += event.dx;
          position.y += event.dy;
        };
      },
      black: () => {
        return (event: { dx: number; dy: number }) => {
          position.x -= event.dx;
          position.y -= event.dy;
        };
      },
    });

    const interactable = interact(image)
      .styleCursor(false)
      .draggable({
        listeners: {
          start: (event) => {
            event.target.style.cursor = "grabbing";
            event.target.style.zIndex = "1000";
            didDrag = true;

            if (ChessState.currentHintPos !== this.position) {
              this.calculateValidMoves();
              ChessState.showHints(this.position);
            }
          },
          move: (event) => {
            positionUpdateFunc(event);

            event.target.style.translate = `${position.x}px ${position.y}px`;
          },
          end: (event) => {
            event.target.style.cursor = "";
            event.target.style.zIndex = "0";

            event.target.style.translate = "0 0";
            position.x = 0;
            position.y = 0;

            ChessState.hideHints();
          },
        },
      });

    this.signal?.addEventListener("abort", () => {
      interactable.unset();
    });
  }

  /**
   * This function takes two numbers and calculates positions from the
   * piece's current position to a position which does not exist using
   * the numbers as a step
   *
   * @param {OffsetNumbers} num1 - The letter/alphabet step
   * @param {OffsetNumbers} num2 - The numeric step
   */
  calculate(num1: OffsetNumbers, num2: OffsetNumbers) {
    assert(this.moves instanceof Array);
    assert(this.moves[this.calculateIndex] instanceof Array);

    try {
      for (let i = 1; true; i++) {
        this.moves![this.calculateIndex]!.push(
          Chess.offsetPosition(this.position, [num1 * i, num2 * i]),
        );
      }
    } catch {
      this.calculateIndex++;
    }
  }
}
