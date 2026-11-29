import type { GameSort } from '@contracts/game'
import { SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import type { CatalogFilters } from '@/entities/game/model/game-search-params'
import { useI18n } from '@/shared/i18n/use-i18n'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { activeFilters } from '../model/active-filters'
import { CatalogFilterDrawer } from './catalog-filter-drawer'
import { SortSelect } from './sort-select'

interface CatalogToolbarProps {
  sort: GameSort
  onSortChange: (sort: GameSort) => void
  filters: CatalogFilters
  onFiltersChange: (filters: CatalogFilters) => void
  searching: boolean
}

/** Sort order and the "Filters" button, which opens the filter drawer and shows how many filters are in use. */
export function CatalogToolbar({ sort, onSortChange, filters, onFiltersChange, searching }: CatalogToolbarProps) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const count = activeFilters(filters, t).length

  return (
    <div className="flex flex-wrap items-center gap-3">
      <SortSelect value={sort} onChange={onSortChange} searching={searching} />
      <Button
        type="button"
        variant="outline"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="rounded-full border-input bg-card px-4 text-foreground pointer-coarse:h-11"
      >
        <SlidersHorizontal aria-hidden="true" />
        {t.catalogFilters.button}
        {count > 0 && (
          <>
            <Badge aria-hidden="true" className="px-1.5 py-0 font-semibold tabular-nums">
              {t.app.number(count)}
            </Badge>
            <span className="sr-only"> {t.catalogFilters.activeCount(count)}</span>
          </>
        )}
      </Button>
      <CatalogFilterDrawer
        open={open}
        filters={filters}
        onClose={() => setOpen(false)}
        onApply={(next) => {
          onFiltersChange(next)
          setOpen(false)
        }}
      />
    </div>
  )
}
