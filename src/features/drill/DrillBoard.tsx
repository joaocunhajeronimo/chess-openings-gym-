import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { Chess } from 'chess.js'
import { Chessboard } from 'react-chessboard'
import type {
  PieceDropHandlerArgs,
  PieceHandlerArgs,
  SquareHandlerArgs,
} from 'react-chessboard'

import type { Side } from '../../domain'

type DrillBoardProps = {
  fen: string
  orientation: Side
  /** Side whose pieces may be moved; null disables interaction. */
  canDragColor: Side | null
  onMove: (from: string, to: string) => boolean
  disabled?: boolean
}

/**
 * Pixels of pointer travel before a drag starts.
 * react-chessboard defaults to 1px, which turns ordinary click wobble into a
 * drag; activated drags swallow the click event (dnd-kit stopPropagation), so
 * click-to-move never sees onSquareClick. 8px matches Chess.com/Lichess feel.
 */
const DRAG_ACTIVATION_DISTANCE = 8

/** react-chessboard pieceType values look like `wP` / `bK`. */
function pieceColor(pieceType: string): Side | null {
  if (pieceType.startsWith('w')) return 'white'
  if (pieceType.startsWith('b')) return 'black'
  return null
}

function legalTargetSquares(fen: string, from: string): string[] {
  try {
    const chess = new Chess(fen)
    return chess.moves({ square: from as never, verbose: true }).map((m) => m.to)
  } catch {
    return []
  }
}

export function DrillBoard({
  fen,
  orientation,
  canDragColor,
  onMove,
  disabled = false,
}: DrillBoardProps) {
  const allowDragging = !disabled && canDragColor !== null
  /** Selection is tied to FEN so a position change invalidates it without an effect. */
  const [selection, setSelection] = useState<{
    fen: string
    square: string
  } | null>(null)

  const selectedSquare =
    !disabled &&
    canDragColor &&
    selection &&
    selection.fen === fen
      ? selection.square
      : null

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setSelection(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const targets = useMemo(() => {
    if (!selectedSquare) return [] as string[]
    return legalTargetSquares(fen, selectedSquare)
  }, [fen, selectedSquare])

  const squareStyles = useMemo(() => {
    const styles: Record<string, CSSProperties> = {}
    if (!selectedSquare) return styles
    styles[selectedSquare] = {
      backgroundColor: 'rgba(196, 163, 90, 0.55)',
    }
    for (const square of targets) {
      styles[square] = {
        background:
          'radial-gradient(circle, rgba(61, 122, 92, 0.55) 28%, transparent 32%)',
      }
    }
    return styles
  }, [selectedSquare, targets])

  function selectSquare(square: string) {
    setSelection({ fen, square })
  }

  function clearSelection() {
    setSelection(null)
  }

  /** Select own piece, or toggle off if it is already selected. */
  function selectOrToggleOwnPiece(square: string) {
    if (selectedSquare === square) {
      clearSelection()
      return
    }
    selectSquare(square)
  }

  function canDragPiece({ piece }: PieceHandlerArgs): boolean {
    if (!allowDragging || !canDragColor) return false
    const color = pieceColor(piece.pieceType)
    return color === canDragColor
  }

  function onPieceDrop({
    sourceSquare,
    targetSquare,
  }: PieceDropHandlerArgs): boolean {
    if (!targetSquare || disabled) return false

    // Same-square "drop" is a click that crossed the drag threshold — treat as
    // click-to-select instead of attempting an illegal e2→e2 move.
    if (sourceSquare === targetSquare) {
      if (!canDragColor) return false
      selectOrToggleOwnPiece(sourceSquare)
      return false
    }

    clearSelection()
    return onMove(sourceSquare, targetSquare)
  }

  function onSquareClick({ square, piece }: SquareHandlerArgs) {
    if (disabled || !canDragColor) return

    if (selectedSquare) {
      if (square === selectedSquare) {
        clearSelection()
        return
      }

      const moved = onMove(selectedSquare, square)
      if (moved) {
        clearSelection()
        return
      }

      // Illegal / wrong target clears selection unless picking another own piece.
      if (piece && pieceColor(piece.pieceType) === canDragColor) {
        selectSquare(square)
      } else {
        clearSelection()
      }
      return
    }

    if (piece && pieceColor(piece.pieceType) === canDragColor) {
      selectSquare(square)
    }
  }

  return (
    <div className="drill-board">
      <Chessboard
        options={{
          id: 'drill-board',
          position: fen,
          boardOrientation: orientation,
          allowDragging,
          dragActivationDistance: DRAG_ACTIVATION_DISTANCE,
          canDragPiece,
          onPieceDrop,
          onSquareClick,
          squareStyles,
          boardStyle: {
            borderRadius: '4px',
            boxShadow: '0 4px 24px rgba(0, 0, 0, 0.35)',
          },
        }}
      />
    </div>
  )
}
