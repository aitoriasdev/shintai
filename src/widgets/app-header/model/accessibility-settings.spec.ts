import { afterEach, expect, it, vi } from 'vitest'
import { DEFAULT_ACCESSIBILITY_SETTINGS, parseAccessibilitySettings } from './accessibility-settings'

afterEach(() => vi.restoreAllMocks())

it('uses the defaults when nothing is saved', () => {
  expect(parseAccessibilitySettings(null)).toEqual(DEFAULT_ACCESSIBILITY_SETTINGS)
})

it('reads saved settings', () => {
  const saved = { reduceMotion: true, highContrast: true, textSize: 'larger', dyslexiaFont: true, textSpacing: true }
  expect(parseAccessibilitySettings(JSON.stringify(saved))).toEqual(saved)
})

it('keeps the valid fields and defaults the rest', () => {
  expect(parseAccessibilitySettings(JSON.stringify({ highContrast: true, textSize: 'huge', reduceMotion: 'yes' }))).toEqual({
    ...DEFAULT_ACCESSIBILITY_SETTINGS,
    highContrast: true,
  })
  expect(parseAccessibilitySettings('[]')).toEqual(DEFAULT_ACCESSIBILITY_SETTINGS)
  expect(parseAccessibilitySettings('null')).toEqual(DEFAULT_ACCESSIBILITY_SETTINGS)
})

it('logs unreadable JSON and uses the defaults', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  expect(parseAccessibilitySettings('{not json')).toEqual(DEFAULT_ACCESSIBILITY_SETTINGS)
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('accessibility settings'), expect.any(SyntaxError))
})
