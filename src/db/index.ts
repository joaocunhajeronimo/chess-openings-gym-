import Dexie, { type EntityTable } from 'dexie'

import type { MasteryCard } from '../domain/types'

/** Placeholder drill session row (filled by drill feature later). */
export type DrillSessionRow = {
  id?: number
  createdAt: number
}

/** Persisted SRS card — mirrors domain `MasteryCard`. */
export type MasteryCardRow = MasteryCard

class ChessOpeningsGymDb extends Dexie {
  drillSessions!: EntityTable<DrillSessionRow, 'id'>
  masteryCards!: EntityTable<MasteryCardRow, 'id'>

  constructor() {
    super('chess-openings-gym')
    this.version(1).stores({
      drillSessions: '++id, createdAt',
      masteryCards: '++id, lineKey, dueAt',
    })
    // Full MasteryCard shape; string id primary key; unique lineKey.
    this.version(2)
      .stores({
        drillSessions: '++id, createdAt',
        masteryCards: 'id, &lineKey, dueAt',
      })
      .upgrade(async (tx) => {
        // Drop placeholder v1 rows (auto-increment id) incompatible with string ids.
        await tx.table('masteryCards').clear()
      })
  }
}

export const db = new ChessOpeningsGymDb()
