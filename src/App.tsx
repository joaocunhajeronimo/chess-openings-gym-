import { useState } from 'react'
import { Chessboard } from 'react-chessboard'

import { START_FEN } from './domain'
import {
  DrillSetup,
  DrillView,
  type DrillConfig,
  type DrillReviewEvent,
} from './features/drill'
import './App.css'
import './features/drill/Drill.css'

type AppScreen = 'home' | 'setup' | 'drill'

/**
 * Tool shell: home → setup → drill.
 * Mastery/SRS persistence hooks via DrillView `onReview` (wired later).
 */
function App() {
  const [screen, setScreen] = useState<AppScreen>('home')
  const [config, setConfig] = useState<DrillConfig | null>(null)
  const dueReviews = 0

  function handleStart(next: DrillConfig) {
    setConfig(next)
    setScreen('drill')
  }

  function handleReview(event: DrillReviewEvent) {
    // Hook point for mastery/SRS (COG mastery todo). Keep a quiet trace for now.
    void event
  }

  if (screen === 'setup') {
    return (
      <div className="app">
        <header className="app-header">
          <h1>Chess Openings Gym</h1>
        </header>
        <DrillSetup
          initial={config ?? undefined}
          onStart={handleStart}
          onCancel={() => setScreen('home')}
        />
      </div>
    )
  }

  if (screen === 'drill' && config) {
    return (
      <div className="app">
        <header className="app-header">
          <h1>Chess Openings Gym</h1>
        </header>
        <DrillView
          key={`${config.variationId}-${config.color}-${config.targetDepthPly}-${config.opponentMode}-${config.openingId}`}
          config={config}
          onExit={() => setScreen('setup')}
          onReview={handleReview}
        />
      </div>
    )
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Chess Openings Gym</h1>
        <p>Drill openings. Build mastery. Local-first.</p>
      </header>

      <div className="app-actions">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setScreen('setup')}
        >
          Start drill
        </button>
        <button type="button" className="btn" disabled>
          Due reviews ({dueReviews})
        </button>
      </div>

      <div className="board-panel">
        <Chessboard
          options={{
            id: 'home-board',
            position: START_FEN,
            allowDragging: false,
            boardStyle: {
              borderRadius: '4px',
              boxShadow: '0 4px 24px rgba(0,0,0,0.35)',
            },
          }}
        />
        <p className="hint">Choose Start drill to practice a seeded line.</p>
      </div>
    </div>
  )
}

export default App
