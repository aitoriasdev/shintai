import type { GameSummary } from '@contracts/game'
import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'
import type { GameSearchParams } from '../model/game-search-params'
import { fetchGameDetails, searchGames } from './game-api'

export const gameQueries = {
  search: (params: GameSearchParams) =>
    infiniteQueryOptions({
      queryKey: ['games', 'search', params] as const,
      queryFn: ({ pageParam, signal }) => searchGames(params, pageParam, signal),
      initialPageParam: null as string | null,
      getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
      staleTime: 60 * 60 * 1000,
    }),

  details: (game: GameSummary) =>
    queryOptions({
      queryKey: ['games', 'details', game.id] as const,
      queryFn: ({ signal }) => fetchGameDetails(game, signal),
      staleTime: Infinity,
    }),
}
