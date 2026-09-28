import ChessAnimation from "../animation.js";
import Chess, { PieceType } from "../chess.js";
import ChessState from "../chess_state.js";
import { assert, match, playSound } from "../utils.js";
import "../../node_modules/@interactjs/auto-start/index.js";
import "../../node_modules/@interactjs/actions/drag/index.js";
import "../../node_modules/@interactjs/dev-tools/index.js";
import interact from "../../node_modules/@interactjs/interact/index.js";

type OffsetNumbers = -1 | 0 | 1;

export default abstract class Piece<T> {
  abstract name: PieceType;
  abstract calculateMoves(): void;
  abstract calculateValidMoves(): void;
  abstract pieceCallback(to: string): void;
  hasValidMove = false;

  signal;
  position;
  validMoves: T | null = null;
  calculateIndex = 0;
  moves: any = null;

  constructor(position: string, signal?: AbortSignal) {
    this.signal = signal;
    this.position = position;
  }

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
    const positionUpdateFunc = match(ChessState.turn, {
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
