import { useEffect, useId, useRef, useState } from 'react'

import type { LineNode, Variation } from '../../domain'
import {
  formatMoveLabel,
  formatMovePair,
  formatPathAsPairs,
  isWhitePly,
  moveNumberForPly,
} from './formatMove'
import {
  isBranchPoint,
  isCurrentNode,
  isDeepOffPath,
  isOnPath,
  isPathAlternative,
  pathIdSet,
  resolveCurrentNodeId,
} from './pathHighlight'
import './VariationTree.css'

export type VariationTreeProps = {
  /** Variation root (first ply of the line). */
  root: LineNode
  /**
   * Node ids from the variation root along the drilled / focused line.
   * Empty = no path highlight (tree still renders).
   */
  path?: string[]
  /**
   * Explicit current node. Defaults to the last id in `path` when omitted.
   */
  currentNodeId?: string
  /** Optional heading above the tree. */
  title?: string
  className?: string
  /** Fired when a node row is activated (click / keyboard). */
  onSelectNode?: (nodeId: string) => void
  /**
   * When true (default) and a path is set, deep off-path subtrees stay
   * collapsed until expanded. Sibling alternatives at branch points stay visible.
   */
  collapseOffPath?: boolean
  /** Show a short hint that nodes are clickable for drill-from-node. */
  showDrillHint?: boolean
}

type MovePairProps = {
  whiteNode: LineNode
  pathIds: ReadonlySet<string>
  currentNodeId: string | undefined
  onSelectNode?: (nodeId: string) => void
  parentOnPath: boolean
  parentChildCount: number
  collapseOffPath: boolean
  forceExpand: boolean
}

/**
 * One display row: White + Black on the same line (`1. e4 e5`), then
 * recursive continuations. Branches after White list alternate Black replies;
 * branches after Black continue as sibling move-pairs.
 */
function MovePairNode({
  whiteNode,
  pathIds,
  currentNodeId,
  onSelectNode,
  parentOnPath,
  parentChildCount,
  collapseOffPath,
  forceExpand,
}: MovePairProps) {
  const onPath = isOnPath(whiteNode.id, pathIds)
  const whiteCurrent = isCurrentNode(whiteNode.id, currentNodeId)
  const hasBranches = isBranchPoint(whiteNode.children.length)
  const isAlt = isPathAlternative(
    whiteNode.id,
    parentOnPath,
    parentChildCount,
    pathIds,
  )
  const deepOff = isDeepOffPath(onPath, isAlt)
  const interactive = Boolean(onSelectNode)
  const currentRef = useRef<HTMLDivElement | null>(null)
  const [manualOpen, setManualOpen] = useState(false)
  const autoOpen = forceExpand || !collapseOffPath || onPath

  const blackChildren = whiteNode.children
  const pathBlack =
    blackChildren.find((c) => pathIds.has(c.id)) ??
    (blackChildren.length === 1 ? blackChildren[0] : undefined)
  // Prefer path black; otherwise first child for a compact mainline display.
  const primaryBlack =
    pathBlack ?? (blackChildren.length > 0 ? blackChildren[0] : undefined)
  const altBlacks = blackChildren.filter((c) => c.id !== primaryBlack?.id)

  const blackOnPath = primaryBlack
    ? isOnPath(primaryBlack.id, pathIds)
    : false
  const blackCurrent = primaryBlack
    ? isCurrentNode(primaryBlack.id, currentNodeId)
    : false
  const pairCurrent = whiteCurrent || blackCurrent
  const pairOnPath = onPath || blackOnPath

  useEffect(() => {
    if (!pairCurrent || !currentRef.current) return
    currentRef.current.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
      behavior: 'smooth',
    })
  }, [pairCurrent, currentNodeId])

  const nextWhiteMoves = primaryBlack?.children ?? []
  const showContinuations =
    (nextWhiteMoves.length > 0 || altBlacks.length > 0) &&
    (autoOpen || manualOpen)

  const canToggleOffPath =
    collapseOffPath &&
    !onPath &&
    (nextWhiteMoves.length > 0 || altBlacks.length > 0) &&
    !forceExpand

  const className = [
    'variation-tree__node',
    'variation-tree__node--pair',
    pairOnPath ? 'is-on-path' : '',
    pairCurrent ? 'is-current' : '',
    hasBranches || nextWhiteMoves.length > 1 ? 'has-branches' : '',
    isAlt ? 'is-alt' : '',
    deepOff ? 'is-off-path' : '',
  ]
    .filter(Boolean)
    .join(' ')

  const pairLabel = formatMovePair(whiteNode, primaryBlack)
  const selectTarget = primaryBlack?.id ?? whiteNode.id

  function activateNode(nodeId: string) {
    onSelectNode?.(nodeId)
  }

  return (
    <li className={className}>
      <div
        ref={pairCurrent ? currentRef : undefined}
        className={
          interactive
            ? 'variation-tree__row variation-tree__row--interactive variation-tree__row--pair'
            : 'variation-tree__row variation-tree__row--pair'
        }
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        aria-current={pairCurrent ? 'true' : undefined}
        aria-label={
          isAlt
            ? `${pairLabel}, alternative branch`
            : hasBranches
              ? `${pairLabel}, branch point with ${blackChildren.length} Black replies`
              : pairLabel
        }
        data-node-id={whiteNode.id}
        data-ply={whiteNode.ply}
        onClick={
          interactive
            ? () => {
                activateNode(selectTarget)
              }
            : undefined
        }
        onKeyDown={
          interactive
            ? (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  activateNode(selectTarget)
                }
              }
            : undefined
        }
      >
        {pairCurrent ? (
          <span className="variation-tree__focus-mark" aria-hidden="true" />
        ) : null}
        <span className="variation-tree__pair">
          <span className="variation-tree__move-num">
            {moveNumberForPly(whiteNode.ply)}.
          </span>
          <button
            type="button"
            className={
              whiteCurrent
                ? 'variation-tree__san variation-tree__san--hit is-current-san'
                : onPath
                  ? 'variation-tree__san variation-tree__san--hit is-on-path-san'
                  : 'variation-tree__san variation-tree__san--hit'
            }
            tabIndex={interactive ? -1 : undefined}
            disabled={!interactive}
            onClick={(event) => {
              event.stopPropagation()
              activateNode(whiteNode.id)
            }}
          >
            {whiteNode.san}
          </button>
          {primaryBlack ? (
            <button
              type="button"
              className={
                blackCurrent
                  ? 'variation-tree__san variation-tree__san--hit is-current-san'
                  : blackOnPath
                    ? 'variation-tree__san variation-tree__san--hit is-on-path-san'
                    : 'variation-tree__san variation-tree__san--hit'
              }
              tabIndex={interactive ? -1 : undefined}
              disabled={!interactive}
              onClick={(event) => {
                event.stopPropagation()
                activateNode(primaryBlack.id)
              }}
            >
              {primaryBlack.san}
            </button>
          ) : null}
        </span>
        {hasBranches ? (
          <span className="variation-tree__branch-mark" title="Branch point">
            {blackChildren.length}
          </span>
        ) : null}
        {isAlt ? (
          <span className="variation-tree__alt-label">alt</span>
        ) : null}
        {canToggleOffPath ? (
          <button
            type="button"
            className="variation-tree__disclose"
            aria-expanded={showContinuations}
            onClick={(event) => {
              event.stopPropagation()
              setManualOpen((v) => !v)
            }}
          >
            {showContinuations
              ? 'Hide'
              : `+${nextWhiteMoves.length + altBlacks.length}`}
          </button>
        ) : null}
      </div>

      {showContinuations ? (
        <ul
          className={
            hasBranches || nextWhiteMoves.length > 1 || altBlacks.length > 0
              ? 'variation-tree__children variation-tree__children--branch'
              : 'variation-tree__children'
          }
        >
          {nextWhiteMoves.map((child) =>
            isWhitePly(child.ply) ? (
              <MovePairNode
                key={child.id}
                whiteNode={child}
                pathIds={pathIds}
                currentNodeId={currentNodeId}
                onSelectNode={onSelectNode}
                parentOnPath={Boolean(primaryBlack && isOnPath(primaryBlack.id, pathIds))}
                parentChildCount={nextWhiteMoves.length}
                collapseOffPath={collapseOffPath}
                forceExpand={forceExpand}
              />
            ) : null,
          )}
          {altBlacks.map((alt) => (
            <AltBlackNode
              key={alt.id}
              blackNode={alt}
              whitePly={whiteNode.ply}
              pathIds={pathIds}
              currentNodeId={currentNodeId}
              onSelectNode={onSelectNode}
              collapseOffPath={collapseOffPath}
              forceExpand={forceExpand}
              parentOnPath={onPath}
              siblingCount={blackChildren.length}
            />
          ))}
        </ul>
      ) : null}
    </li>
  )
}

type AltBlackProps = {
  blackNode: LineNode
  whitePly: number
  pathIds: ReadonlySet<string>
  currentNodeId: string | undefined
  onSelectNode?: (nodeId: string) => void
  collapseOffPath: boolean
  forceExpand: boolean
  parentOnPath: boolean
  siblingCount: number
}

/** Alternate Black reply shown as `N... san` under the White move. */
function AltBlackNode({
  blackNode,
  whitePly,
  pathIds,
  currentNodeId,
  onSelectNode,
  collapseOffPath,
  forceExpand,
  parentOnPath,
  siblingCount,
}: AltBlackProps) {
  const onPath = isOnPath(blackNode.id, pathIds)
  const current = isCurrentNode(blackNode.id, currentNodeId)
  const isAlt = isPathAlternative(
    blackNode.id,
    parentOnPath,
    siblingCount,
    pathIds,
  )
  const deepOff = isDeepOffPath(onPath, isAlt)
  const interactive = Boolean(onSelectNode)
  const [manualOpen, setManualOpen] = useState(false)
  const autoOpen = forceExpand || !collapseOffPath || onPath
  const nextWhite = blackNode.children
  const showChildren = nextWhite.length > 0 && (autoOpen || manualOpen)
  const canToggle =
    collapseOffPath && !onPath && nextWhite.length > 0 && !forceExpand

  const className = [
    'variation-tree__node',
    'variation-tree__node--alt-black',
    onPath ? 'is-on-path' : '',
    current ? 'is-current' : '',
    isAlt ? 'is-alt' : '',
    deepOff ? 'is-off-path' : '',
  ]
    .filter(Boolean)
    .join(' ')

  const label = `${moveNumberForPly(whitePly)}... ${blackNode.san}`

  return (
    <li className={className}>
      <div
        className={
          interactive
            ? 'variation-tree__row variation-tree__row--interactive'
            : 'variation-tree__row'
        }
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        aria-current={current ? 'true' : undefined}
        aria-label={`${label}, alternative branch`}
        data-node-id={blackNode.id}
        data-ply={blackNode.ply}
        onClick={
          interactive
            ? () => {
                onSelectNode?.(blackNode.id)
              }
            : undefined
        }
        onKeyDown={
          interactive
            ? (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  onSelectNode?.(blackNode.id)
                }
              }
            : undefined
        }
      >
        {current ? (
          <span className="variation-tree__focus-mark" aria-hidden="true" />
        ) : null}
        <span className="variation-tree__san">{label}</span>
        <span className="variation-tree__alt-label">alt</span>
        {canToggle ? (
          <button
            type="button"
            className="variation-tree__disclose"
            aria-expanded={showChildren}
            onClick={(event) => {
              event.stopPropagation()
              setManualOpen((v) => !v)
            }}
          >
            {showChildren ? 'Hide' : `+${nextWhite.length}`}
          </button>
        ) : null}
      </div>
      {showChildren ? (
        <ul className="variation-tree__children variation-tree__children--branch">
          {nextWhite.map((child) => (
            <MovePairNode
              key={child.id}
              whiteNode={child}
              pathIds={pathIds}
              currentNodeId={currentNodeId}
              onSelectNode={onSelectNode}
              parentOnPath={onPath}
              parentChildCount={nextWhite.length}
              collapseOffPath={collapseOffPath}
              forceExpand={forceExpand}
            />
          ))}
        </ul>
      ) : null}
    </li>
  )
}

/**
 * Variation tree with path focus, branch highlights, and optional drill-from-node.
 * Mainline moves render as White+Black pairs on one line.
 */
export function VariationTree({
  root,
  path = [],
  currentNodeId,
  title,
  className,
  onSelectNode,
  collapseOffPath = true,
  showDrillHint = false,
}: VariationTreeProps) {
  const pathIds = pathIdSet(path)
  const resolvedCurrent = resolveCurrentNodeId(path, currentNodeId)
  const rootClass = ['variation-tree', className].filter(Boolean).join(' ')
  const [showAllBranches, setShowAllBranches] = useState(false)
  const legendId = useId()
  const hasPath = path.length > 0
  const effectiveCollapse = collapseOffPath && hasPath
  const forceExpand = showAllBranches || !hasPath

  // Root should be White's first move; fall back to single-ply list if not.
  const rootIsWhite = isWhitePly(root.ply)

  return (
    <section className={rootClass} aria-label={title ?? 'Variation tree'}>
      {title ? <h2 className="variation-tree__title">{title}</h2> : null}

      <div className="variation-tree__toolbar">
        {hasPath ? (
          <p
            className="variation-tree__line"
            title={formatPathAsPairs(root, path)}
          >
            <span className="variation-tree__line-label">Selected path</span>
            <span className="variation-tree__line-moves">
              {formatPathAsPairs(root, path)}
            </span>
          </p>
        ) : (
          <p className="variation-tree__line variation-tree__line--empty">
            Full tree — no path selected yet
          </p>
        )}
        <div className="variation-tree__toolbar-actions">
          {effectiveCollapse ? (
            <button
              type="button"
              className="variation-tree__tool-btn"
              aria-pressed={showAllBranches}
              onClick={() => setShowAllBranches((v) => !v)}
            >
              {showAllBranches ? 'Focus path' : 'Show branches'}
            </button>
          ) : null}
        </div>
      </div>

      <ul className="variation-tree__legend" id={legendId}>
        <li>
          <span className="variation-tree__swatch variation-tree__swatch--path" />
          Path
        </li>
        <li>
          <span className="variation-tree__swatch variation-tree__swatch--current" />
          Here
        </li>
        <li>
          <span className="variation-tree__swatch variation-tree__swatch--alt" />
          Alt branch
        </li>
        <li>
          <span className="variation-tree__swatch variation-tree__swatch--branch" />
          Fork
        </li>
      </ul>

      {showDrillHint && onSelectNode ? (
        <p className="variation-tree__hint">
          Select a move to jump the board to that position.
        </p>
      ) : null}

      <ul className="variation-tree__root" aria-describedby={legendId}>
        {rootIsWhite ? (
          <MovePairNode
            key={
              forceExpand ? 'branches-all' : `branches-focus:${path.join('/')}`
            }
            whiteNode={root}
            pathIds={pathIds}
            currentNodeId={resolvedCurrent}
            onSelectNode={onSelectNode}
            parentOnPath={true}
            parentChildCount={1}
            collapseOffPath={effectiveCollapse}
            forceExpand={forceExpand}
          />
        ) : (
          <li className="variation-tree__node">
            <div className="variation-tree__row">
              <span className="variation-tree__san">
                {formatMoveLabel(root)}
              </span>
            </div>
          </li>
        )}
      </ul>
    </section>
  )
}

export type VariationGraphProps = {
  variation: Variation
  path?: string[]
  currentNodeId?: string
  className?: string
  onSelectNode?: (nodeId: string) => void
  /** Override the heading; defaults to the variation name. */
  title?: string
  collapseOffPath?: boolean
  showDrillHint?: boolean
}

/** Convenience wrapper: variation + path props → tree. */
export function VariationGraph({
  variation,
  path,
  currentNodeId,
  className,
  onSelectNode,
  title,
  collapseOffPath,
  showDrillHint,
}: VariationGraphProps) {
  return (
    <VariationTree
      root={variation.root}
      path={path}
      currentNodeId={currentNodeId}
      title={title ?? variation.name}
      className={className}
      onSelectNode={onSelectNode}
      collapseOffPath={collapseOffPath}
      showDrillHint={showDrillHint}
    />
  )
}
