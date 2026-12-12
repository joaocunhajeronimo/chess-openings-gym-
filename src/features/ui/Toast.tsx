import { useEffect } from 'react'

export type ToastMessage = {
  id: number
  text: string
}

type ToastProps = {
  message: ToastMessage | null
  onDismiss: () => void
  /** Auto-dismiss delay in ms. */
  durationMs?: number
}

/** Short-lived hint toast (e.g. locked settings feedback). */
export function Toast({
  message,
  onDismiss,
  durationMs = 2600,
}: ToastProps) {
  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(onDismiss, durationMs)
    return () => window.clearTimeout(timer)
  }, [message, onDismiss, durationMs])

  if (!message) return null

  return (
    <div className="cog-toast" role="status" aria-live="polite">
      {message.text}
    </div>
  )
}
