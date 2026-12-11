import { Chessboard } from 'react-chessboard'
import type { PieceDropHandlerArgs, PieceHandlerArgs } from 'react-chessboard'

import type { Side } from '../../domain'

type DrillBoardProps = {
  fen: string
  orientation: Side
  /** Side whose pieces may be dragged; null disables dragging. */
  canDragColor: Side | null
  onMove: (from: string, to: string) => boolean
  disabled?: boolean
}

function pieceColor(pieceType: string): Side | null {
  const code = pieceType[0]
  if (!code) return null
  if (code === code.toUpperCase() && code !== code.toLowerCase()) return 'white'
  if (code === code.toLowerCase() && code !== code.toUpperCase()) return 'black'
  // react-chessboard uses e.g. "wP" / "bK"
  if (code === 'w') return 'white'
  if (code === 'b') return 'black'
  return null
}

export function DrillBoard({
  fen,
  orientation,
  canDragColor,
  onMove,
  disabled = false,
}: DrillBoardProps) {
  const allowDragging = !disabled && canDragColor !== null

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
    return onMove(sourceSquare, targetSquare)
  }

  return (
    <div className="drill-board">
      <Chessboard
        options={{
          id: 'drill-board',
          position: fen,
          boardOrientation: orientation,
          allowDragging,
          canDragPiece,
          onPieceDrop,
          boardStyle: {
            borderRadius: '4px',
            boxShadow: '0 4px 24px rgba(0, 0, 0, 0.35)',
          },
        }}
      />
    </div>
  )
}
