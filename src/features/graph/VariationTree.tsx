import type { LineNode, Variation } from '../../domain'
import { formatMoveLabel } from './formatMove'
import {
  isCurrentNode,
  isOnPath,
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
}

type TreeNodeProps = {
  node: LineNode
  pathIds: ReadonlySet<string>
  currentNodeId: string | undefined
  onSelectNode?: (nodeId: string) => void
}

function TreeNode({
  node,
  pathIds,
  currentNodeId,
  onSelectNode,
}: TreeNodeProps) {
  const onPath = isOnPath(node.id, pathIds)
  const current = isCurrentNode(node.id, currentNodeId)
  const hasBranches = node.children.length > 1
  const interactive = Boolean(onSelectNode)

  const className = [
    'variation-tree__node',
    onPath ? 'is-on-path' : '',
    current ? 'is-current' : '',
    hasBranches ? 'has-branches' : '',
  ]
    .filter(Boolean)
    .join(' ')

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
        <span className="variation-tree__san">{formatMoveLabel(node)}</span>
        {hasBranches ? (
          <span className="variation-tree__branch-mark" title="Branch point">
            {node.children.length}
          </span>
        ) : null}
      </div>
      {node.children.length > 0 ? (
        <ul className="variation-tree__children">
          {node.children.map((child) => (
            <TreeNode
              key={child.id}
              node={child}
              pathIds={pathIds}
              currentNodeId={currentNodeId}
              onSelectNode={onSelectNode}
            />
          ))}
        </ul>
      ) : null}
    </li>
  )
}

/**
 * Readable MVP variation tree. Highlights `path` and the current node via props.
 * Graph polish (layout, drill-from-node) is deferred to a later phase.
 */
export function VariationTree({
  root,
  path = [],
  currentNodeId,
  title,
  className,
  onSelectNode,
}: VariationTreeProps) {
  const pathIds = pathIdSet(path)
  const resolvedCurrent = resolveCurrentNodeId(path, currentNodeId)
  const rootClass = ['variation-tree', className].filter(Boolean).join(' ')

  return (
    <section className={rootClass} aria-label={title ?? 'Variation tree'}>
      {title ? <h2 className="variation-tree__title">{title}</h2> : null}
      <ul className="variation-tree__root">
        <TreeNode
          node={root}
          pathIds={pathIds}
          currentNodeId={resolvedCurrent}
          onSelectNode={onSelectNode}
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
}

/** Convenience wrapper: variation + path props → tree. */
export function VariationGraph({
  variation,
  path,
  currentNodeId,
  className,
  onSelectNode,
  title,
}: VariationGraphProps) {
  return (
    <VariationTree
      root={variation.root}
      path={path}
      currentNodeId={currentNodeId}
      title={title ?? variation.name}
      className={className}
      onSelectNode={onSelectNode}
    />
  )
}
