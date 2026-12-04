# TODO Chess

## Pieces

- ~~Implement movement and capture logic for~~
  - ~~Pawn~~
  - ~~Rook~~
  - ~~Knight~~
  - ~~Bishop~~
  - ~~Queen~~
  - ~~King~~

- ~~If the king is in check, make it impossible for the pieces to move unless they are defending the king.~~
- ~~If a piece moving to a certain position places the king in check, prevent it from moving there.~~

## Pawns

- ~~Implement pawn promotion logic~~
- ~~Prevent pawns from carrying out an enpassant when doing so puts the king in check.~~
- ~Pawns do not put the opponent king in check when the king is on a promotion point~

## King

- ~~Implement castling~~
- ~~Detect checking and checkmating~~
- ~~Make the king unable to put himself in a position where he would be in check~~
- ~~If king is in check, let him not be able to move to positions where he will still be in check.~~
- ~~Make sure the castling behavior adheres to the official rules of castling~~
- ~~Fix bug where king can move to a position even though it is under attack by a knight~~
- ~When the king is in checkmate, he can go to a cell which is under attack by an opponent piece. Fix that bug~
- ~Fix bug where the knight cannot move when the king is in checkmate even though he can capture the piece placing the king in check or block the check path.~
- ~When trying to validate a king's possible move, if the move is at a promotion zone and it acts as a pawn, offsetPosition throws an assertion error.~

## Dialogs

- ~~Show the user a dialog when it is a checkmate~~
- ~~Show the user a dialog when it is a stalemate~~
- ~Allow users to modify settings during a game.~
- ~Allow users to modify settings before a game starts.~
- ~Promotion dialog does not always open on the right place especially when the pieceFacingDown is black.~

## Moves

- Implement undo and redo

## Rules

- Implement the threefold repetition
- Add time
- Be able to detect
  - Dead positions
  - Threefold repetitions
  - fivefold repetitions
  - fifty-move rule
  - seventy-five move rule

## Customization

- ~Make the user able to change the board colors~
- Make the user able to select who will start
- Make the user able to select:
  - ~The animation duration~
  - ~Whether the board rotates after a move or not~
  - Whether to allow undo and redo before a game starts
  - Make the user able to select if there should be time and how long it should be if so.
  - Whether threefold repetitions and fifty moves without a capture will lead to an automatic draw.

## Board

- ~~Fix the file notation on the board~~
- ~~Make the board capable of rotating based on the move~~
- Allow users to save a game and load the game up when they visit the site again
- Sync a chess engine so users can play against computers
- ~~Add sounds for each operation.~~
- ~~Implement drag and drop~~
- ~When the letters and numbers rotates, make the lettering and numbering still accurate~
- ~Show the pieces that have been captured~
- Prevent the player from being able to play till the board is done rotating
- When black is part of a themePair, the black pieces disappear.
- When a new game is started, clear all current state and variables

## Code

- Make the codebase cleaner and make operations more efficient and document every function and make a function do one thing <!--NEXT-->
- Create an API other users can use
- Add a README.md
- Update the createComponents function to generate all the HTML dynamically except the chessBoard container
- Create a favicon and add it

## Not near Future Tasks

- Implement handicaps
- Implement other chess variants
