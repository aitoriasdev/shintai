import { z } from 'zod'

/** Minimal, stable snapshot of a game. Persisted inside library entries. */
export const gameSummarySchema = z.object({
  /** Wikidata Q-id when available (e.g. `Q17185964`), otherwise `enwiki:<pageId>`. */
  id: z.string().regex(/^(Q\d+|enwiki:\d+)$/),
  /** English Wikipedia page id. */
  pageId: z.number().int().positive(),
  /** Display title, without disambiguation suffixes like "(video game)". */
  title: z.string().min(1).max(300),
  /** Raw Wikipedia page title. */
  wikiTitle: z.string().min(1).max(300),
  description: z.string().max(500).nullable(),
  coverUrl: z.url().nullable(),
  year: z.number().int().nullable(),
})

export type GameSummary = z.infer<typeof gameSummarySchema>

/** Rich, on-demand information about a game. */
export const gameDetailsSchema = z.object({
  /** Plain-text intro of the Wikipedia article. */
  extract: z.string().nullable(),
  /** Larger cover art than the summary's thumbnail, when there is one. */
  coverUrl: z.url().nullable(),
  wikipediaUrl: z.url(),
  /**
   * Earliest release date from Wikidata as an ISO 8601 calendar date, only as precise as Wikidata is:
   * `2013`, `2013-09` or `2013-09-17`. The UI formats it in the user's language.
   */
  releaseDate: z
    .string()
    .regex(/^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/)
    .meta({
      description: 'Earliest release date from Wikidata, ISO 8601, only as precise as Wikidata is (year, month or day).',
      examples: ['2013-09-17', '2013-09', '2013'],
    })
    .nullable(),
  platforms: z.array(z.string()),
  genres: z.array(z.string()),
  developers: z.array(z.string()),
  publishers: z.array(z.string()),
})

export type GameDetails = z.infer<typeof gameDetailsSchema>

export const gameSearchPageSchema = z.object({
  games: z.array(gameSummarySchema),
  /** Opaque cursor for the next page (pass it back as `cursor`), or null when there are no more results. */
  nextCursor: z.string().nullable(),
})

export type GameSearchPage = z.infer<typeof gameSearchPageSchema>

/** Catalogue order. `relevance` (the default) puts the most notable games, or the best matches, first. */
export const GAME_SORTS = ['relevance', 'title-asc', 'title-desc', 'newest', 'oldest'] as const
export type GameSort = (typeof GAME_SORTS)[number]

/** Filter values. Each maps to a Wikipedia category on the server (`server/games/catalog-categories.ts`). */
export const GAME_PLATFORMS = [
  'windows',
  'macos',
  'linux',
  'ps5',
  'ps4',
  'ps3',
  'ps2',
  'ps1',
  'psp',
  'ps-vita',
  'xbox-series',
  'xbox-one',
  'xbox-360',
  'xbox',
  'switch-2',
  'switch',
  'wii-u',
  'wii',
  '3ds',
  'ds',
  'gamecube',
  'n64',
  'snes',
  'nes',
  'gba',
  'game-boy',
  'genesis',
  'dreamcast',
  'arcade',
  'ios',
  'android',
  'browser',
  'dos',
  'amiga',
  'c64',
  'zx-spectrum',
] as const
export type GamePlatform = (typeof GAME_PLATFORMS)[number]

export const GAME_GENRES = [
  'action-adventure',
  'action-rpg',
  'adventure',
  'battle-royale',
  'beat-em-up',
  'fighting',
  'fps',
  'jrpg',
  'metroidvania',
  'mmorpg',
  'open-world',
  'party',
  'platformer',
  'point-and-click',
  'puzzle',
  'racing',
  'rhythm',
  'roguelike',
  'rpg',
  'rts',
  'shoot-em-up',
  'simulation',
  'soulslike',
  'sports',
  'stealth',
  'strategy',
  'survival',
  'survival-horror',
  'tactical-rpg',
  'third-person-shooter',
  'turn-based-strategy',
  'visual-novel',
] as const
export type GameGenre = (typeof GAME_GENRES)[number]

export const GAME_PUBLISHERS = [
  'activision',
  'annapurna',
  'atari',
  'bandai-namco',
  'bethesda',
  'capcom',
  'devolver',
  'ea',
  'focus',
  'koei-tecmo',
  'konami',
  'microsoft',
  'nintendo',
  'paradox',
  'sega',
  'sony',
  'square-enix',
  'take-two',
  'team17',
  'thq',
  'ubisoft',
] as const
export type GamePublisher = (typeof GAME_PUBLISHERS)[number]

export const gameSearchQuerySchema = z.object({
  // Wikipedia caps a search at 300 characters, and the filters take part of that.
  q: z.string().max(100).default(''),
  year: z.coerce.number().int().min(1950).max(2100).optional(),
  sort: z.enum(GAME_SORTS).default('relevance'),
  platform: z.enum(GAME_PLATFORMS).optional(),
  genre: z.enum(GAME_GENRES).optional(),
  publisher: z.enum(GAME_PUBLISHERS).optional(),
  /** `nextCursor` of the previous page: an offset (`48`), or a year position and offset for the year sorts (`3.24`). */
  cursor: z
    .string()
    .regex(/^\d{1,4}(\.\d{1,4})?$/, { error: 'Must be the nextCursor of a previous page' })
    .optional(),
})

export type GameSearchQuery = z.infer<typeof gameSearchQuerySchema>
