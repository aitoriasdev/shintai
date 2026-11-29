import { X } from 'lucide-react'
import { type CatalogFilters, NO_CATALOG_FILTERS } from '@/entities/game/model/game-search-params'
import { useI18n } from '@/shared/i18n/use-i18n'
import { useFocusAfterRemoval } from '@/shared/lib/use-focus-after-removal'
import { activeFilters } from '../model/active-filters'

interface ActiveFilterChipsProps {
  filters: CatalogFilters
  onChange: (filters: CatalogFilters) => void
}

/** The filters in use, each removable on its own, plus "Clear filters" when there are several. */
export function ActiveFilterChips({ filters, onChange }: ActiveFilterChipsProps) {
  const { t } = useI18n()
  const { listRef, removed } = useFocusAfterRemoval<HTMLUListElement>()
  const active = activeFilters(filters, t)
  if (active.length === 0) return null

  return (
    <section aria-label={t.catalogFilters.active}>
      <ul ref={listRef} className="flex flex-wrap items-center gap-2">
        {active.map(({ key, label }, index) => (
          <li key={key}>
            <button
              type="button"
              aria-label={t.catalogFilters.remove(label)}
              onClick={() => {
                removed(index)
                onChange({ ...filters, [key]: null })
              }}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-input bg-card py-1 ps-3 pe-2 text-sm text-foreground hover:bg-muted pointer-coarse:min-h-11"
            >
              {label}
              <X className="size-4 text-muted-foreground" aria-hidden="true" />
            </button>
          </li>
        ))}
        {active.length > 1 && (
          <li>
            <button
              type="button"
              onClick={() => {
                removed(0)
                onChange(NO_CATALOG_FILTERS)
              }}
              className="min-h-9 px-2 text-sm font-medium text-primary underline-offset-4 hover:underline pointer-coarse:min-h-11"
            >
              {t.catalogFilters.clear}
            </button>
          </li>
        )}
      </ul>
    </section>
  )
}
