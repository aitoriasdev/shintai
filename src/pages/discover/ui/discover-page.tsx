import type { GameSort, GameSummary } from '@contracts/game'
import { useInfiniteQuery } from '@tanstack/react-query'
import { SearchX, WifiOff } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { gameQueries } from '@/entities/game/api/game-queries'
import { type CatalogFilters, NO_CATALOG_FILTERS } from '@/entities/game/model/game-search-params'
import { ActiveFilterChips } from './active-filter-chips'
import { CatalogToolbar } from './catalog-toolbar'
import { describeError } from '@/shared/i18n/describe-error'
import { useI18n } from '@/shared/i18n/use-i18n'
import { announce } from '@/shared/lib/announce'
import { useDocumentTitle } from '@/shared/lib/use-document-title'
import { Button } from '@/shared/ui/button'
import { EmptyState } from '@/shared/ui/empty-state'
import { GameGrid } from '@/widgets/game-grid/ui/game-grid'
import { GameGridSkeleton } from '@/widgets/game-grid/ui/game-grid-skeleton'
import { discoverHeading } from '../lib/discover-heading'
import { useDiscoverUrlState } from '../lib/use-discover-url-state'
import { useSkipEmptyPages } from '../lib/use-skip-empty-pages'

interface DiscoverPageProps {
  onOpen: (game: GameSummary) => void
}

export function DiscoverPage({ onOpen }: DiscoverPageProps) {
  const { t } = useI18n()
  // Search, sort and filters live in the URL hash (`#discover?q=zelda&sort=newest&platform=switch`): bookmarkable,
  // shareable, and undone by the back button. The header's search field writes `q` (`useDiscoverSearch`).
  const [discover, setDiscover] = useDiscoverUrlState()
  const { query: text, sort, filters } = discover
  const setSort = (next: GameSort) => setDiscover({ ...discover, sort: next })
  const setFilters = (next: CatalogFilters) => setDiscover({ ...discover, filters: next })
  const search = useInfiniteQuery(gameQueries.search({ text, sort, ...filters }))

  // Wikipedia pagination can repeat a page across offsets: keep the first occurrence.
  const games = useMemo(() => {
    const seen = new Set<string>()
    return (search.data?.pages ?? []).flatMap((page) => page.games).filter((game) => !seen.has(game.id) && !!seen.add(game.id))
  }, [search.data])

  const waitingForGames = useSkipEmptyPages(games.length, search)
  const filtered = Object.values(filters).some((value) => value !== null)
  const heading = discoverHeading(text, filters, t)
  useDocumentTitle(text ? heading : t.discover.title)

  // 4.1.3: tell screen reader users how a new search, sort or filter turned out: once the first games arrive (the
  // year sorts may skip empty pages first), or once it is clear there are none.
  const firstResults = search.data?.pages.find((page) => page.games.length > 0)
  const noResults = search.isSuccess && !waitingForGames && games.length === 0
  useEffect(() => {
    if (firstResults) announce(t.discover.resultCount(heading, firstResults.games.length, firstResults.nextCursor !== null))
    else if (noResults) announce(t.discover.noResults)
  }, [firstResults, noResults, heading, t])

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 tabIndex={-1} className="text-3xl font-bold tracking-tight text-balance text-foreground focus:outline-none sm:text-4xl">
              {heading}
            </h1>
            <p className="mt-1 max-w-prose text-sm text-muted-foreground">{t.discover.intro}</p>
          </div>
          <CatalogToolbar sort={sort} onSortChange={setSort} filters={filters} onFiltersChange={setFilters} searching={text !== ''} />
        </div>
        <ActiveFilterChips filters={filters} onChange={setFilters} />
      </div>

      {search.isPending || waitingForGames ? (
        <GameGridSkeleton label={t.discover.loading} />
      ) : search.isError && !search.data ? (
        <EmptyState icon={<WifiOff className="size-6" />} title={t.discover.loadError}>
          <p role="alert">{describeError(search.error, t)}</p>
          <Button variant="outline" className="mt-4 h-11 rounded-full px-5" onClick={() => search.refetch()}>
            {t.discover.tryAgain}
          </Button>
        </EmptyState>
      ) : games.length === 0 ? (
        <EmptyState icon={<SearchX className="size-6" />} title={t.discover.noResults}>
          {t.discover.noResultsHint(filtered)}
          {filtered && (
            <Button variant="outline" className="mt-4 h-11 rounded-full px-5" onClick={() => setFilters(NO_CATALOG_FILTERS)}>
              {t.catalogFilters.clear}
            </Button>
          )}
        </EmptyState>
      ) : (
        <>
          <GameGrid
            label={t.discover.grid}
            games={games}
            onOpen={onOpen}
            // After a failed page, stop auto-loading (it would retry in a loop) and offer an explicit retry.
            hasMore={search.hasNextPage && !search.isFetchNextPageError}
            isLoadingMore={search.isFetchingNextPage}
            onLoadMore={search.fetchNextPage}
          />
          {search.isFetchNextPageError && (
            <div role="alert" className="flex flex-wrap items-center justify-center gap-3 pt-8 text-sm text-foreground">
              <p>{t.discover.loadMoreError(search.error ? describeError(search.error, t) : '')}</p>
              <Button
                variant="outline"
                disabled={search.isFetchingNextPage}
                onClick={() => search.fetchNextPage()}
                className="h-11 rounded-full px-5"
              >
                {search.isFetchingNextPage ? t.discover.retrying : t.discover.tryAgain}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
