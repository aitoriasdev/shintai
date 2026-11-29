import { Accessibility } from 'lucide-react'
import { useId, useState } from 'react'
import { useI18n } from '@/shared/i18n/use-i18n'
import { cn } from 'cn'
import { AccessibilityOptions } from './accessibility-options'

/**
 * Accessibility settings in a native popover, like the preferences menu: the browser handles Escape, light dismiss
 * and the focus order (the panel follows its button). It sits in the header, so it never covers content (2.4.11).
 */
export function AccessibilityMenu() {
  const { t } = useI18n()
  const panelId = useId()
  const headingId = useId()
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        popoverTarget={panelId}
        aria-expanded={open}
        aria-label={t.accessibility.button}
        title={t.accessibility.button}
        className={cn(
          'grid size-11 shrink-0 place-items-center rounded-full border border-input text-muted-foreground transition-colors [anchor-name:--accessibility] hover:bg-muted hover:text-foreground',
          open && 'bg-muted text-foreground',
        )}
      >
        <Accessibility className="size-5" aria-hidden="true" />
      </button>
      <div
        id={panelId}
        popover="auto"
        role="group"
        aria-labelledby={headingId}
        onToggle={(event) => setOpen(event.newState === 'open')}
        className="accessibility-popover max-h-[calc(100dvh-6rem)] w-80 max-w-[calc(100vw-2rem)] space-y-3 overflow-y-auto rounded-2xl border border-input bg-card p-3 text-foreground shadow-2xl"
      >
        <h2 id={headingId} className="px-2 pt-1 text-sm font-semibold text-foreground">
          {t.accessibility.button}
        </h2>
        <AccessibilityOptions />
      </div>
    </>
  )
}
