import type { GameSort } from '@contracts/game'
import { useId } from 'react'
import { useI18n } from '@/shared/i18n/use-i18n'
import { NativeSelect } from '@/shared/ui/native-select'

const SORTS = ['relevance', 'title-asc', 'title-desc', 'newest', 'oldest'] as const satisfies readonly GameSort[]

interface SortSelectProps {
  value: GameSort
  onChange: (sort: GameSort) => void
  /** While searching, relevance means "best match" rather than "most notable". */
  searching: boolean
}

export function SortSelect({ value, onChange, searching }: SortSelectProps) {
  const id = useId()
  const { t } = useI18n()

  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-sm whitespace-nowrap text-muted-foreground">
        {t.catalogFilters.sortBy}
      </label>
      <NativeSelect
        id={id}
        value={value}
        onChange={(event) => onChange(SORTS.find((sort) => sort === event.target.value) ?? 'relevance')}
        className="rounded-full bg-card text-foreground pointer-coarse:h-11"
      >
        {SORTS.map((sort) => (
          <option key={sort} value={sort}>
            {sort === 'relevance' && searching ? t.catalogFilters.bestMatch : t.catalogFilters.sorts[sort]}
          </option>
        ))}
      </NativeSelect>
    </div>
  )
}
