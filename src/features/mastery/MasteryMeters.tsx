import type { MasterySummary } from '../../domain'

type MasteryMetersProps = {
  summary: MasterySummary
  title?: string
}

function pct(ratio: number): string {
  return `${Math.round(ratio * 100)}%`
}

/** Simple deep vs wide mastery meters (no card chrome). */
export function MasteryMeters({
  summary,
  title = 'Mastery',
}: MasteryMetersProps) {
  return (
    <section className="mastery-meters" aria-label={title}>
      <h2 className="mastery-meters-title">{title}</h2>
      <div className="mastery-meter">
        <div className="mastery-meter-label">
          <span>Deep</span>
          <span>
            {summary.deepPly}/{summary.maxPly || '—'} ({pct(summary.deep)})
          </span>
        </div>
        <div
          className="mastery-meter-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(summary.deep * 100)}
          aria-label="Deep mastery"
        >
          <div
            className="mastery-meter-fill mastery-meter-fill-deep"
            style={{ width: pct(summary.deep) }}
          />
        </div>
      </div>
      <div className="mastery-meter">
        <div className="mastery-meter-label">
          <span>Wide</span>
          <span>
            {summary.wideCount}/{summary.wideTotal} ({pct(summary.wide)})
          </span>
        </div>
        <div
          className="mastery-meter-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(summary.wide * 100)}
          aria-label="Wide mastery"
        >
          <div
            className="mastery-meter-fill mastery-meter-fill-wide"
            style={{ width: pct(summary.wide) }}
          />
        </div>
      </div>
    </section>
  )
}
