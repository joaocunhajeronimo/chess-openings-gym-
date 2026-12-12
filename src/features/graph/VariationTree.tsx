import { useEffect, useId, useRef, useState } from 'react'

import type { LineNode, Variation } from '../../domain'
import { formatMoveLabel } from './formatMove'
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

type TreeNodeProps = {
  node: LineNode
  pathIds: ReadonlySet<string>
  currentNodeId: string | undefined
  onSelectNode?: (nodeId: string) => void
  parentOnPath: boolean
  parentChildCount: number
  collapseOffPath: boolean
  forceExpand: boolean
}

function TreeNode({
  node,
  pathIds,
  currentNodeId,
  onSelectNode,
  parentOnPath,
  parentChildCount,
  collapseOffPath,
  forceExpand,
}: TreeNodeProps) {
  const onPath = isOnPath(node.id, pathIds)
  const current = isCurrentNode(node.id, currentNodeId)
  const hasBranches = isBranchPoint(node.children.length)
  const isAlt = isPathAlternative(
    node.id,
    parentOnPath,
    parentChildCount,
    pathIds,
  )
  const deepOff = isDeepOffPath(onPath, isAlt)
  const interactive = Boolean(onSelectNode)
  const currentRef = useRef<HTMLDivElement | null>(null)
  // Manual open for off-path nodes only; path / forceExpand always show children.
  const [manualOpen, setManualOpen] = useState(false)
  const autoOpen = forceExpand || !collapseOffPath || onPath

  useEffect(() => {
    if (!current || !currentRef.current) return
    currentRef.current.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
      behavior: 'smooth',
    })
  }, [current, currentNodeId])

  const showChildren =
    node.children.length > 0 && (autoOpen || manualOpen)

  // Off-path (alt or deep) with children: allow expand/collapse disclosure.
  const canToggleOffPath =
    collapseOffPath &&
    !onPath &&
    node.children.length > 0 &&
    !forceExpand

  const className = [
    'variation-tree__node',
    onPath ? 'is-on-path' : '',
    current ? 'is-current' : '',
    hasBranches ? 'has-branches' : '',
    isAlt ? 'is-alt' : '',
    deepOff ? 'is-off-path' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <li className={className}>
      <div
        ref={current ? currentRef : undefined}
        className={
          interactive
            ? 'variation-tree__row variation-tree__row--interactive'
            : 'variation-tree__row'
        }
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        aria-current={current ? 'true' : undefined}
        aria-label={
          isAlt
            ? `${formatMoveLabel(node)}, alternative branch`
            : hasBranches
              ? `${formatMoveLabel(node)}, branch point with ${node.children.length} continuations`
              : formatMoveLabel(node)
        }
        data-node-id={node.id}
        data-ply={node.ply}
        onClick={
          interactive
            ? () => {
                onSelectNode?.(node.id)
              }
            : undefined
        }
        onKeyDown={
          interactive
            ? (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  onSelectNode?.(node.id)
                }
              }
            : undefined
        }
      >
        {current ? (
          <span className="variation-tree__focus-mark" aria-hidden="true" />
        ) : null}
        <span className="variation-tree__san">{formatMoveLabel(node)}</span>
        {hasBranches ? (
          <span className="variation-tree__branch-mark" title="Branch point">
            {node.children.length}
          </span>
        ) : null}
        {isAlt ? (
          <span className="variation-tree__alt-label">alt</span>
        ) : null}
        {canToggleOffPath ? (
          <button
            type="button"
            className="variation-tree__disclose"
            aria-expanded={showChildren}
            onClick={(event) => {
              event.stopPropagation()
              setManualOpen((v) => !v)
            }}
          >
            {showChildren ? 'Hide' : `+${node.children.length}`}
          </button>
        ) : null}
      </div>
      {showChildren ? (
        <ul
          className={
            hasBranches
              ? 'variation-tree__children variation-tree__children--branch'
              : 'variation-tree__children'
          }
        >
          {node.children.map((child) => (
            <TreeNode
              key={child.id}
              node={child}
              pathIds={pathIds}
              currentNodeId={currentNodeId}
              onSelectNode={onSelectNode}
              parentOnPath={onPath}
              parentChildCount={node.children.length}
              collapseOffPath={collapseOffPath}
              forceExpand={forceExpand}
            />
          ))}
        </ul>
      ) : null}
    </li>
  )
}

function pathSummary(root: LineNode, path: string[]): string {
  if (path.length === 0) return 'No line selected'
  const labels: string[] = []
  let node: LineNode | undefined = root
  if (path[0] !== root.id) return 'No line selected'
  labels.push(formatMoveLabel(root))
  for (let i = 1; i < path.length; i++) {
    node = node.children.find((c) => c.id === path[i])
    if (!node) break
    labels.push(formatMoveLabel(node))
  }
  return labels.join('  ·  ')
}

/**
 * Variation tree with path focus, branch highlights, and optional drill-from-node.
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
  // With no focused path, keep the full tree open (nothing to collapse toward).
  const effectiveCollapse = collapseOffPath && hasPath
  const forceExpand = showAllBranches || !hasPath

  return (
    <section className={rootClass} aria-label={title ?? 'Variation tree'}>
      {title ? <h2 className="variation-tree__title">{title}</h2> : null}

      <div className="variation-tree__toolbar">
        {hasPath ? (
          <p className="variation-tree__line" title={pathSummary(root, path)}>
            <span className="variation-tree__line-label">Selected path</span>
            <span className="variation-tree__line-moves">
              {pathSummary(root, path)}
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
        <TreeNode
          key={forceExpand ? 'branches-all' : `branches-focus:${path.join('/')}`}
          node={root}
          pathIds={pathIds}
          currentNodeId={resolvedCurrent}
          onSelectNode={onSelectNode}
          parentOnPath={true}
          parentChildCount={1}
          collapseOffPath={effectiveCollapse}
          forceExpand={forceExpand}
        />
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
