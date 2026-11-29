import type { GameDetails, GameSearchPage, GameSummary } from '@contracts/game'
import { apiRequest } from '@/shared/api/api-client'
import { DEFAULT_GAME_SORT, type GameSearchParams } from '../model/game-search-params'

/** One catalogue page. Parameters at their defaults are left out of the URL. */
export function searchGames(
  { text, sort, year, platform, genre, publisher }: GameSearchParams,
  cursor: string | null,
  signal?: AbortSignal,
) {
  return apiRequest<GameSearchPage>('/api/games/search', {
    params: { q: text, sort: sort === DEFAULT_GAME_SORT ? null : sort, year, platform, genre, publisher, cursor },
    signal,
  })
}

export function fetchGameDetails(game: GameSummary, signal?: AbortSignal) {
  return apiRequest<GameDetails>(`/api/games/${game.pageId}/details`, {
    params: { qid: game.id.startsWith('Q') ? game.id : null },
    signal,
  })
}
