import { ProblemError } from '../http/problem'

/** Where a catalogue page starts: a position in the year walk (year sorts only) and an offset within it. */
export interface SearchCursor {
  yearIndex: number
  offset: number
}

/** CirrusSearch serves at most the first 10,000 results of a search. */
export const MAX_SEARCH_OFFSET = 9_999

/** `48` for the plain sorts, `3.24` (year position 3, offset 24) for the year sorts. The contract checks the digits. */
export function parseCursor(cursor: string | undefined, byYear: boolean): SearchCursor {
  if (cursor === undefined) return { yearIndex: 0, offset: 0 }
  const [first, second] = cursor.split('.').map(Number)
  if (byYear !== (second !== undefined)) {
    const detail = 'Must be the nextCursor of a previous page with the same sort'
    throw new ProblemError('validation-failed', { detail: `cursor: ${detail}`, errors: [{ parameter: 'cursor', detail }] })
  }
  return byYear ? { yearIndex: first, offset: second } : { yearIndex: 0, offset: first }
}

export function formatCursor(cursor: SearchCursor | null, byYear: boolean): string | null {
  if (cursor === null || cursor.offset > MAX_SEARCH_OFFSET) return null
  return byYear ? `${cursor.yearIndex}.${cursor.offset}` : String(cursor.offset)
}
