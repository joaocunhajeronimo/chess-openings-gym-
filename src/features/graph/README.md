# Variation graph

Readable tree of a seeded variation with path focus, branch highlights, and
optional drill-from-node.

## Usage

```tsx
import { VariationGraph } from '../features/graph'
import { loadVariationById } from '../domain'

const doc = loadVariationById('caro-kann-classic')

<VariationGraph
  variation={doc.variation}
  path={['ck-e4', 'ck-c6', 'ck-d4', 'ck-d5', 'ck-Nc3']}
  currentNodeId="ck-Nc3"
  showDrillHint
  onSelectNode={(nodeId) => {
    /* jump drill session to this node */
  }}
/>
```

## Props

| Prop | Meaning |
| --- | --- |
| `root` / `variation` | Tree to render |
| `path` | Node ids from root along the focused line |
| `currentNodeId` | Active node (defaults to last id in `path`) |
| `onSelectNode` | Click / keyboard → drill-from-node (or custom) |
| `collapseOffPath` | Collapse deep side lines (default `true`); sibling alts stay visible |
| `showDrillHint` | Short “click to drill” hint when `onSelectNode` is set |

## Visual states

- **Path** — accent rail + fill on the focused line
- **Here** — current node marker + stronger border
- **Alt** — dashed sibling at a branch point (not on the path)
- **Branch** — numeric badge when a node has 2+ continuations
- **Show all branches / Focus line** — expand or collapse off-path depth
