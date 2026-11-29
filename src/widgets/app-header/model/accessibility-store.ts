import { readPreference, writePreference } from '@/shared/lib/preference-storage'
import {
  ACCESSIBILITY_STORAGE_KEY,
  type AccessibilitySettings,
  DEFAULT_ACCESSIBILITY_SETTINGS,
  parseAccessibilitySettings,
} from './accessibility-settings'

/** The operating system's "increase contrast" setting turns high contrast on, whatever the menu says. */
export const OS_MORE_CONTRAST_QUERY = '(prefers-contrast: more)'
/** The operating system's "reduce motion" setting is honoured by the stylesheet and Motion directly. */
export const OS_REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

const moreContrastQuery = window.matchMedia(OS_MORE_CONTRAST_QUERY)

let settings = parseAccessibilitySettings(readPreference(ACCESSIBILITY_STORAGE_KEY))
const listeners = new Set<() => void>()

/**
 * Each setting is a `data-*` attribute on `<html>`, removed when off, so the stylesheet (and the inline script in
 * `index.html`, which sets the same attributes before the first paint) needs no other state.
 */
function applyToDocument() {
  const root = document.documentElement
  const set = (name: string, value: string | false) => {
    if (value) root.setAttribute(name, value)
    else root.removeAttribute(name)
  }
  set('data-motion', settings.reduceMotion && 'reduce')
  set('data-contrast', (settings.highContrast || moreContrastQuery.matches) && 'more')
  set('data-text-size', settings.textSize !== 'default' && settings.textSize)
  set('data-font', settings.dyslexiaFont && 'dyslexia')
  set('data-text-spacing', settings.textSpacing && 'wide')
}
applyToDocument()

// Follows the operating system live, like the "System" theme.
moreContrastQuery.addEventListener('change', applyToDocument)

export function getAccessibilitySettings(): AccessibilitySettings {
  return settings
}

export function updateAccessibilitySettings(changes: Partial<AccessibilitySettings>) {
  settings = { ...settings, ...changes }
  writePreference(ACCESSIBILITY_STORAGE_KEY, JSON.stringify(settings))
  applyToDocument()
  listeners.forEach((listener) => listener())
}

export function resetAccessibilitySettings() {
  updateAccessibilitySettings(DEFAULT_ACCESSIBILITY_SETTINGS)
}

export function subscribeToAccessibility(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
