# TODO Chess

## Pieces

- ~~Implement movement and capture logic for~~
  - ~~Pawn~~
  - ~~Rook~~
  - ~~Knight~~
  - ~~Bishop~~
  - ~~Queen~~
  - ~~King~~

- If the king is in check, make it impossible for the pieces to move unless they are defending the king.
- If a piece moving to a certain position places the king in check, prevent it from moving there.

## Pawns

- ~~Implement pawn promotion logic~~
- Prevent pawns from carrying out an enpassant when doing so puts the king in check.

## King

- ~~Implement castling~~
- Detect checking and checkmating
- Make the king unable to put himself in a position where he would be in check
- If king is in check, let him not be able to move to positions where he will still be in check.
- Make sure the castling behavior adheres to the official rules of castling
