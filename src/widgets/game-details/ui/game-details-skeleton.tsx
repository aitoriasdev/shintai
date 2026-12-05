import { useI18n } from '@/shared/i18n/use-i18n'
import { Skeleton } from '@/shared/ui/skeleton'

/** Line widths of the intro placeholder: six lines, as many as the clamped intro shows. */
const INTRO_LINES = ['100%', '97%', '99%', '94%', '98%', '72%']

/** Label width and chip widths (rem) of each fact placeholder: released, platforms, genres, developers, publishers. */
const FACTS = [
  { label: 5, chips: [7] },
  { label: 5.5, chips: [8, 6, 5] },
  { label: 4, chips: [7, 5.5] },
  { label: 6, chips: [7.5, 8] },
  { label: 5.5, chips: [8] },
]

/**
 * Placeholder for the game's details while they load, laid out like the loaded view (intro, "Show more", facts
 * and the Wikipedia link), so the dialog doesn't jump when they arrive. Each bar sits in a line box of the real
 * text's size (`1lh`), so it follows the text-size and spacing settings too.
 */
export function GameDetailsSkeleton() {
  const { t } = useI18n()

  return (
    <div role="status" className="space-y-6">
      <span className="sr-only">{t.details.loading}…</span>
      <div aria-hidden="true" className="space-y-6">
        <div className="space-y-2">
          <div className="text-sm leading-relaxed">
            {INTRO_LINES.map((width, index) => (
              <div key={index} className="flex h-[1lh] items-center">
                <Skeleton className="h-[0.7lh] rounded" style={{ width }} />
              </div>
            ))}
          </div>
          <div className="flex min-h-9 items-center text-sm">
            <Skeleton className="h-[1em] w-20 rounded" />
          </div>
        </div>

        <div className="grid gap-x-6 gap-y-4 border-t border-border pt-5 sm:grid-cols-2">
          {FACTS.map(({ label, chips }, index) => (
            <div key={index}>
              <div className="mb-1.5 flex h-[1lh] items-center text-sm">
                <Skeleton className="h-[1em] rounded" style={{ width: `${label}rem` }} />
              </div>
              <div className="flex flex-wrap gap-1.5 text-xs">
                {chips.map((width, chip) => (
                  <Skeleton key={chip} className="h-[calc(1lh+0.5rem)] rounded-full" style={{ width: `${width}rem` }} />
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex min-h-9 items-center text-sm">
          <Skeleton className="h-[1em] w-40 rounded" />
        </div>
      </div>
    </div>
  )
}
