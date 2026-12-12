# Opening seed schema

Curated static JSON for Chess Openings Gym. Matches the plan domain sketch: **Opening → Variation → LineNode**. Moves are validated with chess.js (every SAN legal from the parent FEN). No scraped wiki prose.

## Catalog — `index.json`

| Field | Type | Notes |
| --- | --- | --- |
| `schemaVersion` | number | Currently `1` |
| `description` | string | Human summary |
| `openings[]` | OpeningSummary | Catalog entries |
| `openings[].id` | string | Stable opening id (e.g. `caro-kann`) |
| `openings[].name` | string | Display name |
| `openings[].eco` | string? | ECO range label |
| `openings[].variations[]` | VariationSummary | Lines under this opening |
| `variations[].id` | string | Stable variation id |
| `variations[].name` | string | Display name |
| `variations[].file` | string | Relative path to variation JSON in this folder |
| `variations[].maxPly` | number? | Deepest ply in the tree (informational) |
| `variations[].nodeCount` | number? | Node count (informational) |
| `variations[].branchPoints` | number? | Nodes with >1 child (informational) |

## Variation file — e.g. `caro-kann-classic.json`

Top-level object:

| Field | Type | Notes |
| --- | --- | --- |
| `schemaVersion` | number | Currently `1` |
| `licensing` | string | Licensing / provenance note (required for MVP seeds) |
| `opening` | Opening | Opening metadata (denormalized for single-file load) |
| `variation` | Variation | The line tree |

### Opening

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | Matches catalog |
| `name` | string | |
| `eco` | string? | |
| `description` | string? | Short original copy only |

### Variation

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | Matches catalog |
| `openingId` | string | Parent opening id |
| `name` | string | ECO-aware short name, e.g. `Classical Variation` |
| `description` | string? | Short original copy |
| `root` | LineNode | First ply after the start position |

### LineNode

One book move from its parent position (parent of `root` is the standard start FEN).

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | Stable within the variation tree |
| `san` | string | Standard Algebraic Notation for this ply |
| `uci` | string? | From+to[+promo], e.g. `e2e4` |
| `fenAfter` | string? | FEN after this move |
| `ply` | number | Half-move index from start (`1` = White’s first move) |
| `children` | LineNode[] | Book continuations / branches (empty = leaf) |
| `parentId` | string? | Optional back-link; omitted in MVP seeds (recoverable by walk) |

**Invariants**

1. `ply` increases by 1 along every parent → child edge.
2. `san` is legal in chess.js from the parent FEN (`root` uses the standard start position).
3. If `fenAfter` / `uci` are present, they match chess.js for that move.
4. Sibling children are alternative replies from the same parent (branch points).

## Start position

```
rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1
```

## Licensing

Seed files include a `licensing` field. MVP data is **original curated move sequences** (moves as facts are not copyrightable). Do not paste large Wikipedia/Wikibooks prose or tables. No scraping.
