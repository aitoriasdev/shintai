import { useEffect } from 'react'

interface InfiniteResults {
  hasNextPage: boolean
  isFetching: boolean
  isError: boolean
  fetchNextPage: () => unknown
}

/**
 * The year sorts can return a page with no games yet but a cursor to continue (a run of empty years under narrow
 * filters). With no grid there is nothing to scroll, so fetch the next page straight away. Returns true while it
 * does, so the page can keep showing its loading state instead of "No games found".
 */
export function useSkipEmptyPages(gameCount: number, results: InfiniteResults): boolean {
  const waiting = gameCount === 0 && results.hasNextPage && !results.isError
  const { isFetching, fetchNextPage } = results

  useEffect(() => {
    if (waiting && !isFetching) void fetchNextPage()
  }, [waiting, isFetching, fetchNextPage])

  return waiting
}
