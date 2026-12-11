/** Domain types — filled in by the domain-model wave. */

export type Side = 'white' | 'black'

export type OpponentMode = 'auto' | 'manual'

export type Opening = {
  id: string
  name: string
  eco?: string
  description?: string
}

export type DrillSessionStatus = 'active' | 'passed' | 'failed'
