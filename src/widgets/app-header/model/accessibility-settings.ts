export const TEXT_SIZES = ['default', 'large', 'larger'] as const
export type TextSize = (typeof TEXT_SIZES)[number]

/** What the visitor chose in the accessibility menu. Operating-system preferences are applied on top (see the store). */
export interface AccessibilitySettings {
  reduceMotion: boolean
  highContrast: boolean
  textSize: TextSize
  dyslexiaFont: boolean
  textSpacing: boolean
}

/** Also read by the inline script in `index.html`, which applies the settings before the first paint. */
export const ACCESSIBILITY_STORAGE_KEY = 'shintai.accessibility'

export const DEFAULT_ACCESSIBILITY_SETTINGS: AccessibilitySettings = {
  reduceMotion: false,
  highContrast: false,
  textSize: 'default',
  dyslexiaFont: false,
  textSpacing: false,
}

function isTextSize(value: unknown): value is TextSize {
  return typeof value === 'string' && (TEXT_SIZES as readonly string[]).includes(value)
}

/**
 * Reads saved settings, keeping each valid field and using the default for anything missing or malformed, so a
 * corrupted or older value never breaks the page. Invalid JSON is logged.
 */
export function parseAccessibilitySettings(raw: string | null): AccessibilitySettings {
  if (raw === null) return DEFAULT_ACCESSIBILITY_SETTINGS
  let saved: unknown
  try {
    saved = JSON.parse(raw)
  } catch (error) {
    console.warn('Ignoring unreadable accessibility settings; using the defaults.', error)
    return DEFAULT_ACCESSIBILITY_SETTINGS
  }
  if (typeof saved !== 'object' || saved === null) return DEFAULT_ACCESSIBILITY_SETTINGS
  const field = (key: keyof AccessibilitySettings) => (saved as Record<string, unknown>)[key]
  const flag = (key: Exclude<keyof AccessibilitySettings, 'textSize'>) =>
    typeof field(key) === 'boolean' ? (field(key) as boolean) : DEFAULT_ACCESSIBILITY_SETTINGS[key]
  return {
    reduceMotion: flag('reduceMotion'),
    highContrast: flag('highContrast'),
    textSize: isTextSize(field('textSize')) ? (field('textSize') as TextSize) : DEFAULT_ACCESSIBILITY_SETTINGS.textSize,
    dyslexiaFont: flag('dyslexiaFont'),
    textSpacing: flag('textSpacing'),
  }
}
