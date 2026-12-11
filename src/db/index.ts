import Dexie, { type EntityTable } from 'dexie'

/** Placeholder tables for drill sessions and SRS cards (filled in later waves). */
export type DrillSessionRow = {
  id?: number
  createdAt: number
}

export type MasteryCardRow = {
  id?: number
  lineKey: string
  dueAt: number
}

class ChessOpeningsGymDb extends Dexie {
  drillSessions!: EntityTable<DrillSessionRow, 'id'>
  masteryCards!: EntityTable<MasteryCardRow, 'id'>

  constructor() {
    super('chess-openings-gym')
    this.version(1).stores({
      drillSessions: '++id, createdAt',
      masteryCards: '++id, lineKey, dueAt',
    })
  }
}

export const db = new ChessOpeningsGymDb()
