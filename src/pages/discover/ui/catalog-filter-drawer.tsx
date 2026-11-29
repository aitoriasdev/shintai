import { X } from 'lucide-react'
import { useId } from 'react'
import type { CatalogFilters } from '@/entities/game/model/game-search-params'
import { useI18n } from '@/shared/i18n/use-i18n'
import { Dialog } from '@/shared/ui/dialog'
import { CatalogFilterForm } from './catalog-filter-form'

interface CatalogFilterDrawerProps {
  open: boolean
  filters: CatalogFilters
  onClose: () => void
  onApply: (filters: CatalogFilters) => void
}

/** The filters in a side drawer (a modal dialog along the end edge). Closing it without "Show games" discards changes. */
export function CatalogFilterDrawer({ open, filters, onClose, onApply }: CatalogFilterDrawerProps) {
  const { t } = useI18n()
  const titleId = useId()

  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId} placement="end">
      <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-4">
        <h2 id={titleId} className="text-lg font-semibold text-foreground">
          {t.catalogFilters.title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.catalogFilters.close}
          className="grid size-11 place-items-center rounded-full bg-muted text-foreground transition-colors hover:bg-border"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>
      {/* Remounted on every opening, so the draft starts from the filters in use. */}
      <CatalogFilterForm key={String(open)} initial={filters} onApply={onApply} />
    </Dialog>
  )
}
