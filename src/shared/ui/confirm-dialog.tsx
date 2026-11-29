import { useId, useRef } from 'react'
import { useI18n } from '@/shared/i18n/use-i18n'
import { Button } from './button'
import { Dialog } from './dialog'

interface ConfirmDialogProps {
  open: boolean
  /** The question, e.g. "Remove “Celeste” from your library?". */
  title: string
  /** What happens if the user goes ahead. */
  description: string
  /** A verb for the destructive action, e.g. "Remove". */
  confirmLabel: string
  onConfirm: () => void
  /** Cancel, Escape and the backdrop all call this. */
  onCancel: () => void
}

/**
 * Asks before a destructive action, in place of `window.confirm`: an `alertdialog` in the app's own style and
 * language. Focus starts on Cancel, so pressing Enter straight away loses nothing.
 */
export function ConfirmDialog({ open, title, description, confirmLabel, onConfirm, onCancel }: ConfirmDialogProps) {
  const { t } = useI18n()
  const id = useId()
  const cancelRef = useRef<HTMLButtonElement>(null)

  return (
    <Dialog
      open={open}
      onClose={onCancel}
      role="alertdialog"
      labelledBy={`${id}-title`}
      describedBy={`${id}-description`}
      placement="alert"
      initialFocus={cancelRef}
    >
      <div className="space-y-2 p-6 pb-5">
        <h2 id={`${id}-title`} className="text-lg font-semibold text-balance text-foreground">
          {title}
        </h2>
        <p id={`${id}-description`} className="text-sm text-muted-foreground">
          {description}
        </p>
      </div>
      <div className="flex flex-col gap-2 px-6 pb-6 sm:flex-row sm:justify-end">
        <Button ref={cancelRef} variant="outline" className="h-11 rounded-full px-5" onClick={onCancel}>
          {t.app.cancel}
        </Button>
        <Button variant="destructive" className="h-11 rounded-full px-5" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  )
}
