import { useEffect, useState } from 'react'
import { Chessboard } from 'react-chessboard'

import {
  DRILL_DEFAULTS,
  START_FEN,
  findVariationSummary,
  type MasterySummary,
} from './domain'
import {
  DrillSetup,
  DrillView,
  type DrillConfig,
  type DrillReviewEvent,
} from './features/drill'
import {
  DueReviewsStub,
  MasteryMeters,
  getMasterySummary,
  listDueCards,
  recordFail,
  recordPass,
} from './features/mastery'
import { WatchView } from './features/watch'
import './App.css'
import './features/drill/Drill.css'
import './features/watch/Watch.css'

type AppScreen = 'home' | 'setup' | 'drill' | 'watch'

const LAST_CONFIG_KEY = 'cog:last-drill-config'

function loadLastConfig(): DrillConfig | null {
  try {
    const raw = localStorage.getItem(LAST_CONFIG_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as DrillConfig
    if (!parsed?.variationId || !parsed?.openingId) return null
    return parsed
  } catch {
    return null
  }
}

function saveLastConfig(config: DrillConfig) {
  try {
    localStorage.setItem(LAST_CONFIG_KEY, JSON.stringify(config))
  } catch {
    // Ignore quota / private mode.
  }
}

function variationLabel(config: DrillConfig): string {
  const meta = findVariationSummary(config.variationId)
  if (!meta) return config.variationId
  const { opening, variation } = meta
  if (
    variation.name.includes(opening.name) ||
    opening.name.includes(variation.name)
  ) {
    return variation.name
  }
  return `${opening.name}, ${variation.name}`
}

function refreshSummary(
  setSummary: (summary: MasterySummary | null) => void,
) {
  void getMasterySummary().then(setSummary)
}

/**
 * Tool shell: home → setup → drill.
 * Wires mastery SRS (recordPass/Fail, due count, meters) and variation graph via DrillView.
 */
function App() {
  const [screen, setScreen] = useState<AppScreen>('home')
  const [config, setConfig] = useState<DrillConfig | null>(() => loadLastConfig())
  const [lastConfig, setLastConfig] = useState<DrillConfig | null>(() =>
    loadLastConfig(),
  )
  const [summary, setSummary] = useState<MasterySummary | null>(null)
  const [homeEpoch, setHomeEpoch] = useState(0)

  useEffect(() => {
    let cancelled = false
    void getMasterySummary().then((next) => {
      if (!cancelled) setSummary(next)
    })
    return () => {
      cancelled = true
    }
  }, [])

  function goHome() {
    setScreen('home')
    setHomeEpoch((n) => n + 1)
    refreshSummary(setSummary)
  }

  function handleStart(next: DrillConfig) {
    setConfig(next)
    setLastConfig(next)
    saveLastConfig(next)
    setScreen('drill')
  }

  function handleWatch(next: DrillConfig) {
    setConfig(next)
    setLastConfig(next)
    saveLastConfig(next)
    setScreen('watch')
  }

  function handleContinue() {
    const next = lastConfig ?? loadLastConfig()
    if (!next) return
    handleStart(next)
  }

  async function handleDueReviews() {
    const due = await listDueCards(Date.now(), 1)
    if (due.length === 0) return
    const variationId = due[0].lineKey.split(':')[0] ?? ''
    const meta = findVariationSummary(variationId)
    const openingId = meta?.opening.id
    if (!openingId) {
      setScreen('setup')
      return
    }
    handleStart({
      openingId,
      variationId,
      color: lastConfig?.color ?? DRILL_DEFAULTS.color,
      targetDepthPly:
        lastConfig?.targetDepthPly ?? DRILL_DEFAULTS.targetDepthPly,
      opponentMode: lastConfig?.opponentMode ?? DRILL_DEFAULTS.opponentMode,
    })
  }

  function handleReview(event: DrillReviewEvent) {
    const options = {
      depthReached: event.depthReached,
      branchesSeen: 1,
    }
    void (event.result === 'pass'
      ? recordPass(event.lineKey, options)
      : recordFail(event.lineKey, options)
    ).then(() => refreshSummary(setSummary))
  }

  if (screen === 'setup') {
    return (
      <div className="app">
        <header className="app-header">
          <p className="app-brand">Chess Openings Gym</p>
        </header>
        <DrillSetup
          initial={config ?? lastConfig ?? undefined}
          onStart={handleStart}
          onWatch={handleWatch}
          onCancel={goHome}
        />
      </div>
    )
  }

  if (screen === 'watch' && config) {
    return (
      <div className="app app--drill">
        <header className="app-header app-header--compact">
          <p className="app-brand">Chess Openings Gym</p>
        </header>
        <WatchView
          key={`watch-${config.variationId}-${config.color}-${config.targetDepthPly}-${config.openingId}`}
          config={config}
          onExit={() => setScreen('setup')}
          onDrill={() => handleStart(config)}
        />
      </div>
    )
  }

  if (screen === 'drill' && config) {
    return (
      <div className="app app--drill">
        <header className="app-header app-header--compact">
          <p className="app-brand">Chess Openings Gym</p>
        </header>
        <DrillView
          key={`${config.variationId}-${config.color}-${config.targetDepthPly}-${config.opponentMode}-${config.openingId}`}
          config={config}
          onExit={() => setScreen('setup')}
          onReview={handleReview}
          masterySummary={summary}
        />
      </div>
    )
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="app-brand app-brand--hero">Chess Openings Gym</h1>
        <p className="app-tagline">Drill lines. Remember them.</p>
      </header>

      <div className="app-actions">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setScreen('setup')}
        >
          Start drill
        </button>
        <DueReviewsStub
          key={homeEpoch}
          onStartReviews={() => {
            void handleDueReviews()
          }}
        />
      </div>

      {lastConfig ? (
        <button
          type="button"
          className="continue-link"
          onClick={handleContinue}
        >
          Continue {variationLabel(lastConfig)} ·{' '}
          {lastConfig.color === 'white' ? 'White' : 'Black'} ·{' '}
          {lastConfig.targetDepthPly} moves
        </button>
      ) : null}

      <div className="board-panel">
        <Chessboard
          options={{
            id: 'home-board',
            position: START_FEN,
            allowDragging: false,
            boardStyle: {
              borderRadius: '3px',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.45)',
            },
          }}
        />
      </div>

      <div className="home-mastery">
        <MasteryMeters
          summary={
            summary ?? {
              deepPly: 0,
              maxPly: 0,
              deep: 0,
              wideCount: 0,
              wideTotal: 1,
              wide: 0,
              cardCount: 0,
              dueCount: 0,
            }
          }
          title="Your mastery"
        />
      </div>
    </div>
  )
}

export default App
