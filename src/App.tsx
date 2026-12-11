import { Chessboard } from 'react-chessboard'
import { DueReviewsStub } from './features/mastery'
import './App.css'

/**
 * Tool shell — drill loop and graph land in sibling feature PRs.
 * Due reviews count is live from mastery SRS (Dexie).
 */
function App() {
  return (
    <div className="app">
      <header className="app-header">
        <h1>Chess Openings Gym</h1>
        <p>Drill openings. Build mastery. Local-first.</p>
      </header>

      <div className="app-actions">
        <button type="button" className="btn btn-primary" disabled>
          Start drill
        </button>
        <DueReviewsStub disabled />
      </div>

      <div className="board-panel">
        <Chessboard
          options={{
            id: 'home-board',
            position: 'start',
            allowDragging: false,
            boardStyle: {
              borderRadius: '4px',
              boxShadow: '0 4px 24px rgba(0,0,0,0.35)',
            },
          }}
        />
        <p className="hint">Board preview — drill UX coming next.</p>
      </div>
    </div>
  )
}

export default App
