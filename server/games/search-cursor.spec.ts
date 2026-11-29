import { expect, it } from 'vitest'
import { ProblemError } from '../http/problem'
import { formatCursor, parseCursor } from './search-cursor'

it('round-trips plain and year cursors', () => {
  expect(parseCursor(formatCursor({ yearIndex: 0, offset: 48 }, false) ?? undefined, false)).toEqual({ yearIndex: 0, offset: 48 })
  expect(parseCursor(formatCursor({ yearIndex: 3, offset: 24 }, true) ?? undefined, true)).toEqual({ yearIndex: 3, offset: 24 })
})

it('starts at the beginning without a cursor', () => {
  expect(parseCursor(undefined, true)).toEqual({ yearIndex: 0, offset: 0 })
})

it('refuses a cursor from another kind of sort', () => {
  expect(() => parseCursor('3.24', false)).toThrow(ProblemError)
  expect(() => parseCursor('48', true)).toThrow(ProblemError)
})

it('ends the results past the last offset Wikipedia serves', () => {
  expect(formatCursor({ yearIndex: 0, offset: 10_008 }, false)).toBeNull()
  expect(formatCursor(null, true)).toBeNull()
})
