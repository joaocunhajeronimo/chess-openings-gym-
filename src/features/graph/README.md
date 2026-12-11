# Variation graph (MVP)

Readable tree of a seeded variation. Highlights the current drill path and node via props.

## Usage

```tsx
import { VariationGraph } from '../features/graph'
import { loadVariationById } from '../domain'

const doc = loadVariationById('caro-kann-classic')

<VariationGraph
  variation={doc.variation}
  path={['ck-e4', 'ck-c6', 'ck-d4', 'ck-d5', 'ck-Nc3']}
  currentNodeId="ck-Nc3"
/>
```

## Props

| Prop | Meaning |
| --- | --- |
| `root` / `variation` | Tree to render |
| `path` | Node ids from root along the focused line |
| `currentNodeId` | Active node (defaults to last id in `path`) |
| `onSelectNode` | Optional click handler (drill-from-node later) |

Polish (rich layout, branch focus) is a later plan phase.
