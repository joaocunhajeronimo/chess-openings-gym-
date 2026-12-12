import { useCallback, useEffect, useState } from 'react'
import { Chessboard } from 'react-chessboard'

import {
  DRILL_DEFAULTS,
  START_FEN,
  findVariationSummary,
  type MasterySummary,
  type Side,
} from './domain'
import {
  DrillSetup,
  DrillView,
  defaultDrillConfig,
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
import { Toast, type ToastMessage } from './features/ui/Toast'
import './App.css'
import './features/drill/Drill.css'
import './features/watch/Watch.css'
import './features/ui/Toast.css'

type AppMode = 'idle' | 'drill' | 'watch'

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

function refreshSummary(
  setSummary: (summary: MasterySummary | null) => void,
) {
  void getMasterySummary().then(setSummary)
}

/**
 * Single main screen: collapsible setup + board + drill/watch.
 * Session-changing settings lock while a drill/watch is in progress; flip stays free.
 */
function App() {
  const [config, setConfig] = useState<DrillConfig>(() =>
    defaultDrillConfig(loadLastConfig() ?? undefined),
  )
  const [mode, setMode] = useState<AppMode>('idle')
  const [orientation, setOrientation] = useState<Side>(
    () => loadLastConfig()?.color ?? DRILL_DEFAULTS.color,
  )
  const [panelCollapsed, setPanelCollapsed] = useState(false)
  const [sessionActive, setSessionActive] = useState(false)
  const [summary, setSummary] = useState<MasterySummary | null>(null)
  const [homeEpoch, setHomeEpoch] = useState(0)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  /** Bumps DrillView remount only when intentionally starting a run. */
  const [drillRunId, setDrillRunId] = useState(0)
  const [watchRunId, setWatchRunId] = useState(0)

  const locked = mode !== 'idle' && sessionActive

  useEffect(() => {
    let cancelled = false
    void getMasterySummary().then((next) => {
      if (!cancelled) setSummary(next)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const showToast = useCallback((text: string) => {
    setToast({ id: Date.now(), text })
  }, [])

  const dismissToast = useCallback(() => {
    setToast(null)
  }, [])

  function handleConfigChange(next: DrillConfig) {
    const colorChanged = next.color !== config.color
    setConfig(next)
    saveLastConfig(next)
    if (colorChanged) {
      setOrientation(next.color)
    }
    // Finished session + setup edit → return to idle preview (don't auto-restart).
    if (mode !== 'idle' && !sessionActive) {
      setMode('idle')
      setPanelCollapsed(false)
      setHomeEpoch((n) => n + 1)
      refreshSummary(setSummary)
    }
  }

  function handleFlip() {
    setOrientation((o) => (o === 'white' ? 'black' : 'white'))
  }

  function handleStart(next: DrillConfig) {
    setConfig(next)
    saveLastConfig(next)
    setMode('drill')
    setSessionActive(true)
    setPanelCollapsed(true)
    setDrillRunId((n) => n + 1)
  }

  function handleWatch(next: DrillConfig) {
    setConfig(next)
    saveLastConfig(next)
    setMode('watch')
    setSessionActive(false)
    setPanelCollapsed(true)
    setWatchRunId((n) => n + 1)
  }

  function endSession() {
    setMode('idle')
    setSessionActive(false)
    setPanelCollapsed(false)
    setHomeEpoch((n) => n + 1)
    refreshSummary(setSummary)
  }

  async function handleDueReviews() {
    if (locked) {
      showToast(
        'Stop the session to change opening, side, depth, or opponent.',
      )
      return
    }
    const due = await listDueCards(Date.now(), 1)
    if (due.length === 0) return
    const variationId = due[0].lineKey.split(':')[0] ?? ''
    const meta = findVariationSummary(variationId)
    const openingId = meta?.opening.id
    if (!openingId) return
    const next = defaultDrillConfig({
      openingId,
      variationId,
      color: config.color,
      targetDepthPly: config.targetDepthPly,
      opponentMode: config.opponentMode,
    })
    handleStart(next)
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

  return (
    <div className={`app${mode !== 'idle' ? ' app--drill' : ''}`}>
      <header className="app-header app-header--compact">
        <h1 className="app-brand">Chess Openings Gym</h1>
        {mode === 'idle' ? (
          <p className="app-tagline">Drill lines. Remember them.</p>
        ) : null}
      </header>

      <DrillSetup
        value={config}
        onChange={handleConfigChange}
        onStart={handleStart}
        onWatch={handleWatch}
        orientation={orientation}
        onFlip={handleFlip}
        locked={locked}
        onLockedAttempt={showToast}
        collapsed={panelCollapsed}
        onToggleCollapsed={() => setPanelCollapsed((v) => !v)}
        hideStartActions={locked}
        onStopSession={mode !== 'idle' ? endSession : undefined}
        stopLabel={mode === 'watch' ? 'End watch' : 'End drill'}
      />

      {mode === 'idle' ? (
        <>
          <div className="app-actions">
            <DueReviewsStub
              key={homeEpoch}
              onStartReviews={() => {
                void handleDueReviews()
              }}
            />
          </div>

          <div className="board-panel">
            <Chessboard
              options={{
                id: 'home-board',
                position: START_FEN,
                boardOrientation: orientation,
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
        </>
      ) : null}

      {mode === 'drill' ? (
        <DrillView
          key={`drill-${drillRunId}`}
          config={config}
          orientation={orientation}
          onExit={endSession}
          onReview={handleReview}
          masterySummary={summary}
          onActiveChange={setSessionActive}
        />
      ) : null}

      {mode === 'watch' ? (
        <WatchView
          key={`watch-${watchRunId}`}
          config={config}
          orientation={orientation}
          onExit={endSession}
          onDrill={() => handleStart(config)}
          onActiveChange={setSessionActive}
        />
      ) : null}

      <Toast message={toast} onDismiss={dismissToast} />
    </div>
  )
}

export default App
