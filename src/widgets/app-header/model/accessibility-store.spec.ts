import { afterEach, expect, it } from 'vitest'
import { ACCESSIBILITY_STORAGE_KEY, DEFAULT_ACCESSIBILITY_SETTINGS } from './accessibility-settings'
import {
  getAccessibilitySettings,
  resetAccessibilitySettings,
  subscribeToAccessibility,
  updateAccessibilitySettings,
} from './accessibility-store'

afterEach(() => {
  resetAccessibilitySettings()
  window.localStorage.clear()
})

const root = document.documentElement

it('applies each setting to <html> and saves it', () => {
  updateAccessibilitySettings({ reduceMotion: true, highContrast: true, textSize: 'larger', dyslexiaFont: true, textSpacing: true })

  expect(root.dataset).toMatchObject({ motion: 'reduce', contrast: 'more', textSize: 'larger', font: 'dyslexia', textSpacing: 'wide' })
  expect(JSON.parse(window.localStorage.getItem(ACCESSIBILITY_STORAGE_KEY) ?? '')).toEqual(getAccessibilitySettings())
})

it('removes the attributes again when reset', () => {
  updateAccessibilitySettings({ reduceMotion: true, textSize: 'large', dyslexiaFont: true })
  resetAccessibilitySettings()

  expect(getAccessibilitySettings()).toEqual(DEFAULT_ACCESSIBILITY_SETTINGS)
  for (const name of ['data-motion', 'data-contrast', 'data-text-size', 'data-font', 'data-text-spacing']) {
    expect(root.hasAttribute(name)).toBe(false)
  }
})

it('notifies subscribers of every change', () => {
  let calls = 0
  const unsubscribe = subscribeToAccessibility(() => calls++)
  updateAccessibilitySettings({ textSpacing: true })
  unsubscribe()
  updateAccessibilitySettings({ textSpacing: false })
  expect(calls).toBe(1)
})

it('scales the root font size with the text size', () => {
  const rootSize = () => getComputedStyle(root).fontSize
  expect(rootSize()).toBe('16px')
  updateAccessibilitySettings({ textSize: 'large' })
  expect(rootSize()).toBe('18px')
  updateAccessibilitySettings({ textSize: 'larger' })
  expect(rootSize()).toBe('20px')
})
