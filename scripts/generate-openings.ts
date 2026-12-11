/**
 * Generate curated opening seed JSON from SAN trees, validated with chess.js.
 * Run: npx tsx scripts/generate-openings.ts
 */
import { writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Chess } from 'chess.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const outDir = join(__dirname, '../src/data/openings')

const LICENSING =
  'Original curated move sequence for Chess Openings Gym. Moves are public-domain facts; labels and tree structure are original. Not copied from Wikipedia/Wikibooks prose or tables.'

type SanTree = {
  san: string
  id: string
  children?: SanTree[]
}

type LineNode = {
  id: string
  san: string
  uci: string
  fenAfter: string
  ply: number
  children: LineNode[]
}

type OpeningSpec = {
  file: string
  opening: {
    id: string
    name: string
    eco: string
    description: string
  }
  variation: {
    id: string
    name: string
    description: string
  }
  tree: SanTree
}

function buildNode(chess: Chess, node: SanTree, ply: number): LineNode {
  const before = chess.fen()
  const move = chess.move(node.san)
  if (!move) {
    throw new Error(`Illegal SAN "${node.san}" at ply ${ply} from FEN ${before}`)
  }
  const built: LineNode = {
    id: node.id,
    san: move.san,
    uci: `${move.from}${move.to}${move.promotion ?? ''}`,
    fenAfter: chess.fen(),
    ply,
    children: [],
  }
  for (const child of node.children ?? []) {
    const childChess = new Chess(chess.fen())
    built.children.push(buildNode(childChess, child, ply + 1))
  }
  return built
}

function countStats(root: LineNode): {
  maxPly: number
  nodeCount: number
  branchPoints: number
} {
  let maxPly = 0
  let nodeCount = 0
  let branchPoints = 0
  const walk = (n: LineNode) => {
    nodeCount += 1
    maxPly = Math.max(maxPly, n.ply)
    if (n.children.length > 1) branchPoints += 1
    for (const c of n.children) walk(c)
  }
  walk(root)
  return { maxPly, nodeCount, branchPoints }
}

/** Helper: linear SAN list → nested tree with ids `${prefix}-${san}` */
function line(prefix: string, sans: string[], branchesAt?: Record<number, SanTree[]>): SanTree {
  if (sans.length === 0) throw new Error('empty line')
  const [first, ...rest] = sans
  const id = `${prefix}-${first.replace(/[+=#]/g, '')}`
  if (rest.length === 0) {
    return { san: first, id, children: branchesAt?.[0] }
  }
  const child = line(prefix, rest, shiftBranches(branchesAt))
  const extras = branchesAt?.[0] ?? []
  return { san: first, id, children: [child, ...extras] }
}

function shiftBranches(
  branchesAt?: Record<number, SanTree[]>,
): Record<number, SanTree[]> | undefined {
  if (!branchesAt) return undefined
  const next: Record<number, SanTree[]> = {}
  for (const [k, v] of Object.entries(branchesAt)) {
    const n = Number(k) - 1
    if (n >= 0) next[n] = v
  }
  return Object.keys(next).length ? next : undefined
}

const openings: OpeningSpec[] = [
  {
    file: 'sicilian-najdorf.json',
    opening: {
      id: 'sicilian',
      name: 'Sicilian Defence',
      eco: 'B20–B99',
      description:
        'Asymmetrical reply 1…c5 to 1.e4, fighting for the d4 square and unbalancing the pawn structure.',
    },
    variation: {
      id: 'sicilian-najdorf',
      name: 'Sicilian Najdorf',
      description:
        'Open Sicilian into the Najdorf: 1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6.',
    },
    tree: line('si', ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6']),
  },
  {
    file: 'french-winawer.json',
    opening: {
      id: 'french',
      name: 'French Defence',
      eco: 'C00–C19',
      description:
        'Solid 1…e6 aiming for …d5; often leads to closed centers and queenside play for Black.',
    },
    variation: {
      id: 'french-winawer',
      name: 'French Winawer',
      description:
        'Classical 3.Nc3 met by 3…Bb4 (Winawer); short Advance branch 3.e5.',
    },
    tree: line(
      'fr',
      ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Bb4', 'e5', 'c5'],
      {
        // After 1.e4 e6 2.d4 d5 (index 3), sibling of 3.Nc3:
        3: [
          line('fr-adv', ['e5', 'c5', 'c3', 'Nc6']),
        ],
      },
    ),
  },
  {
    file: 'ruy-lopez-main.json',
    opening: {
      id: 'ruy-lopez',
      name: 'Ruy Lopez',
      eco: 'C60–C99',
      description:
        'Spanish Game: after 1.e4 e5 2.Nf3 Nc6, White pins with 3.Bb5.',
    },
    variation: {
      id: 'ruy-lopez-main',
      name: 'Ruy Lopez Morphy',
      description:
        'Morphy Defence 3…a6 4.Ba4 Nf6 5.O-O Be7, plus Berlin 3…Nf6.',
    },
    tree: line(
      'rl',
      ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7'],
      {
        // After 3.Bb5, Berlin instead of a6:
        4: [line('rl-ber', ['Nf6', 'O-O', 'Nxe4'])],
      },
    ),
  },
  {
    file: 'queens-gambit-declined.json',
    opening: {
      id: 'queens-gambit',
      name: "Queen's Gambit",
      eco: 'D06–D69',
      description:
        '1.d4 d5 2.c4 — White offers a wing pawn to challenge Black’s center.',
    },
    variation: {
      id: 'queens-gambit-declined',
      name: "Queen's Gambit Declined",
      description:
        'Orthodox Declined: 2…e6 3.Nc3 Nf6 4.Bg5 Be7 5.e3 O-O.',
    },
    tree: line('qg', [
      'd4',
      'd5',
      'c4',
      'e6',
      'Nc3',
      'Nf6',
      'Bg5',
      'Be7',
      'e3',
      'O-O',
    ]),
  },
  {
    file: 'kings-indian-classical.json',
    opening: {
      id: 'kings-indian',
      name: "King's Indian Defence",
      eco: 'E60–E99',
      description:
        'Hypermodern defence: Black fianchettoes and allows a big White center before striking back.',
    },
    variation: {
      id: 'kings-indian-classical',
      name: "King's Indian Classical",
      description:
        'Classical setup 1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.Nf3 O-O 6.Be2.',
    },
    tree: line('ki', [
      'd4',
      'Nf6',
      'c4',
      'g6',
      'Nc3',
      'Bg7',
      'e4',
      'd6',
      'Nf3',
      'O-O',
      'Be2',
      'e5',
    ]),
  },
  {
    file: 'london-system.json',
    opening: {
      id: 'london',
      name: 'London System',
      eco: 'D00–D02',
      description:
        'Solid Queen’s Pawn setup with an early Bf4, aiming for a sturdy triangle and easy development.',
    },
    variation: {
      id: 'london-system-main',
      name: 'London System',
      description:
        'Main setup 1.d4 d5 2.Nf3 Nf6 3.Bf4 e6 4.e3 c5 5.c3 Nc6.',
    },
    tree: line('lo', ['d4', 'd5', 'Nf3', 'Nf6', 'Bf4', 'e6', 'e3', 'c5', 'c3', 'Nc6']),
  },
  {
    file: 'scotch-game.json',
    opening: {
      id: 'scotch',
      name: 'Scotch Game',
      eco: 'C45',
      description:
        'Open game where White challenges the center early with 3.d4 after 1.e4 e5 2.Nf3 Nc6.',
    },
    variation: {
      id: 'scotch-game-main',
      name: 'Scotch Game',
      description:
        'Mainline 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bb4, plus 4…Bc5 branch.',
    },
    tree: line(
      'sc',
      ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Nf6', 'Nc3', 'Bb4'],
      {
        // After 4.Nxd4 (index 6), sibling of 4…Nf6:
        6: [line('sc-bc5', ['Bc5', 'Be3', 'Qf6'])],
      },
    ),
  },
]

type CatalogEntry = {
  id: string
  name: string
  eco: string
  variations: Array<{
    id: string
    name: string
    file: string
    maxPly: number
    nodeCount: number
    branchPoints: number
  }>
}

// Keep existing seeds in catalog order, then append new ones.
const existingCatalogOpenings: CatalogEntry[] = [
  {
    id: 'caro-kann',
    name: 'Caro-Kann Defence',
    eco: 'B10–B19',
    variations: [
      {
        id: 'caro-kann-classic',
        name: 'Caro-Kann Classic',
        file: 'caro-kann-classic.json',
        maxPly: 11,
        nodeCount: 14,
        branchPoints: 1,
      },
    ],
  },
  {
    id: 'italian-game',
    name: 'Italian Game',
    eco: 'C50–C59',
    variations: [
      {
        id: 'italian-game-main',
        name: 'Italian Game',
        file: 'italian-game.json',
        maxPly: 6,
        nodeCount: 6,
        branchPoints: 0,
      },
    ],
  },
]

const newCatalog: CatalogEntry[] = []

for (const spec of openings) {
  const root = buildNode(new Chess(), spec.tree, 1)
  const stats = countStats(root)
  const doc = {
    schemaVersion: 1,
    licensing: LICENSING,
    opening: spec.opening,
    variation: {
      id: spec.variation.id,
      openingId: spec.opening.id,
      name: spec.variation.name,
      description: spec.variation.description,
      root,
    },
  }
  const path = join(outDir, spec.file)
  writeFileSync(path, `${JSON.stringify(doc, null, 2)}\n`)
  console.log(`wrote ${spec.file} (${stats.nodeCount} nodes, maxPly ${stats.maxPly})`)

  newCatalog.push({
    id: spec.opening.id,
    name: spec.opening.name,
    eco: spec.opening.eco,
    variations: [
      {
        id: spec.variation.id,
        name: spec.variation.name,
        file: spec.file,
        ...stats,
      },
    ],
  })
}

const catalog = {
  schemaVersion: 1,
  description:
    'Catalog of curated opening seed files for Chess Openings Gym.',
  openings: [...existingCatalogOpenings, ...newCatalog],
}

writeFileSync(join(outDir, 'index.json'), `${JSON.stringify(catalog, null, 2)}\n`)
console.log(`catalog: ${catalog.openings.length} openings`)
