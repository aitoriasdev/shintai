import { type FormEvent, useState } from 'react'
import { type CatalogFilters, NO_CATALOG_FILTERS } from '@/entities/game/model/game-search-params'
import { useI18n } from '@/shared/i18n/use-i18n'
import { Button } from '@/shared/ui/button'
import { catalogYears, genreOptions, platformOptions, publisherOptions } from '../model/filter-options'
import { FilterSelect } from './filter-select'

const YEAR_OPTIONS = catalogYears(new Date().getFullYear()).map((year) => ({ value: year, label: String(year) }))

interface CatalogFilterFormProps {
  initial: CatalogFilters
  onApply: (filters: CatalogFilters) => void
}

/**
 * The drawer's filters, as a draft: changing them doesn't reload the grid behind the drawer. "Show games" applies
 * them; "Clear filters" resets the draft.
 */
export function CatalogFilterForm({ initial, onApply }: CatalogFilterFormProps) {
  const { t, locale } = useI18n()
  const f = t.catalogFilters
  const [draft, setDraft] = useState(initial)
  const set =
    <K extends keyof CatalogFilters>(key: K) =>
    (value: CatalogFilters[K]) =>
      setDraft((current) => ({ ...current, [key]: value }))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    onApply(draft)
  }

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
        <FilterSelect label={f.year} anyLabel={f.anyYear} value={draft.year} options={YEAR_OPTIONS} onChange={set('year')} />
        <FilterSelect
          label={f.platform}
          anyLabel={f.anyPlatform}
          value={draft.platform}
          options={platformOptions(t)}
          onChange={set('platform')}
        />
        <FilterSelect label={f.genre} anyLabel={f.anyGenre} value={draft.genre} options={genreOptions(t, locale)} onChange={set('genre')} />
        <FilterSelect
          label={f.publisher}
          anyLabel={f.anyPublisher}
          value={draft.publisher}
          options={publisherOptions(t, locale)}
          onChange={set('publisher')}
          hint={f.publisherHint}
        />
      </div>
      <div className="flex gap-3 border-t border-border px-5 py-4">
        <Button type="button" variant="outline" className="h-11 flex-1 rounded-full" onClick={() => setDraft(NO_CATALOG_FILTERS)}>
          {f.clear}
        </Button>
        <Button type="submit" className="h-11 flex-1 rounded-full">
          {f.apply}
        </Button>
      </div>
    </form>
  )
}
