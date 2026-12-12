import { useEffect, useState } from 'react'

import { getDueCount } from './store'

type DueReviewsStubProps = {
  /** Optional click handler when reviews exist. */
  onStartReviews?: () => void
  disabled?: boolean
}

/**
 * Optional home-shell control: shows live due-review count from Dexie.
 * Full review UX lands in a later polish wave.
 */
export function DueReviewsStub({
  onStartReviews,
  disabled = false,
}: DueReviewsStubProps) {
  const [due, setDue] = useState(0)

  useEffect(() => {
    let cancelled = false
    void getDueCount().then((count) => {
      if (!cancelled) setDue(count)
    })
    return () => {
      cancelled = true
    }
  }, [disabled])

  return (
    <button
      type="button"
      className="btn"
      disabled={disabled || due === 0}
      onClick={onStartReviews}
    >
      Due reviews ({due})
    </button>
  )
}
