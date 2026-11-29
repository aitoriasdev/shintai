import { AnimatePresence, m } from 'motion/react'
import { type ReactNode, type RefObject, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { cn } from 'cn'
import { focusFallback } from '../lib/focus-fallback'
import { isTopDialog, pushDialog } from './dialog-stack'

/**
 * `center`: a card in the middle of the screen (a sheet from the bottom on phones). `end`: a full-height panel along
 * the inline end edge (the right in left-to-right languages), for side drawers. `alert`: a small card in the middle
 * of every screen, for confirmations.
 */
const placements = {
  center: {
    overlay: 'items-end justify-center sm:items-center sm:p-6',
    panel: 'max-h-[92dvh] w-full max-w-4xl rounded-t-3xl border sm:rounded-3xl',
    motion: { hidden: { y: 40, scale: 0.98 }, shown: { y: 0, scale: 1 } },
  },
  end: {
    overlay: 'justify-end',
    panel: 'flex h-dvh w-full max-w-sm flex-col border-s',
    motion: { hidden: { x: '100%' }, shown: { x: 0 } },
  },
  alert: {
    overlay: 'items-center justify-center p-4',
    panel: 'w-full max-w-md rounded-3xl border',
    motion: { hidden: { y: 12, scale: 0.96 }, shown: { y: 0, scale: 1 } },
  },
} as const

interface DialogProps {
  open: boolean
  onClose: () => void
  /** Id of the element that names the dialog. */
  labelledBy: string
  /** Id of the element that describes it; an `alertdialog` should have one. */
  describedBy?: string
  /** `alertdialog` for a question that needs an answer before going on, such as a confirmation. */
  role?: 'dialog' | 'alertdialog'
  placement?: keyof typeof placements
  /** Gets focus on open instead of the panel, e.g. the safe choice of a confirmation. */
  initialFocus?: RefObject<HTMLElement | null>
  children: ReactNode
}

/**
 * Accessible modal dialog: the rest of the page becomes `inert` (focus and screen readers stay
 * inside), Escape and the backdrop close it, page scroll is locked and focus is restored on close
 * (to the opener, or, when the opener has been removed meanwhile, to the dialog beneath or the main content).
 * Dialogs stack: one opened from another (a confirmation) makes it inert too, and Escape closes the top one only.
 *
 * Global live regions (`LiveAnnouncer`, `ErrorToast`) portal to `<body>`, outside the inert root,
 * so they keep working while a dialog is open.
 */
export function Dialog({
  open,
  onClose,
  labelledBy,
  describedBy,
  role = 'dialog',
  placement = 'center',
  initialFocus,
  children,
}: DialogProps) {
  const styles = placements[placement]
  const overlayRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const overlay = overlayRef.current
    if (!open || !overlay) return
    const previouslyFocused = document.activeElement as HTMLElement | null
    const { overflow } = document.body.style

    const close = pushDialog(overlay)
    document.body.style.overflow = 'hidden'
    const firstFocus = initialFocus?.current ?? panelRef.current
    firstFocus?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isTopDialog(overlay)) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      const beneath = close()
      document.body.style.overflow = overflow
      const target = previouslyFocused?.isConnected
        ? previouslyFocused
        : (beneath?.querySelector<HTMLElement>('[aria-modal="true"]') ?? focusFallback())
      target?.focus()
    }
  }, [open, onClose, initialFocus])

  return createPortal(
    <AnimatePresence>
      {open && (
        <m.div
          ref={overlayRef}
          // `w-screen`: also cover the scrollbar gutter the page reserves (`scrollbar-gutter: stable`).
          className={cn('fixed inset-0 z-50 flex w-screen', styles.overlay)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
          <m.div
            ref={panelRef}
            role={role}
            aria-modal="true"
            aria-labelledby={labelledBy}
            aria-describedby={describedBy}
            tabIndex={-1}
            className={cn('relative overflow-y-auto border-input bg-card shadow-2xl focus:outline-none', styles.panel)}
            initial={styles.motion.hidden}
            animate={styles.motion.shown}
            exit={styles.motion.hidden}
            transition={{ type: 'spring', stiffness: 420, damping: 36 }}
          >
            {children}
          </m.div>
        </m.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
