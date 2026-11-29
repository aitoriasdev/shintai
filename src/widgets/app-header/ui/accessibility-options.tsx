import { RotateCcw } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { useI18n } from '@/shared/i18n/use-i18n'
import { announce } from '@/shared/lib/announce'
import { useMediaQuery } from '@/shared/lib/use-media-query'
import { Button } from '@/shared/ui/button'
import { NativeSwitch } from '@/shared/ui/native-switch'
import { SegmentedControl } from '@/shared/ui/segmented-control'
import type { TextSize } from '../model/accessibility-settings'
import {
  getAccessibilitySettings,
  OS_MORE_CONTRAST_QUERY,
  OS_REDUCED_MOTION_QUERY,
  resetAccessibilitySettings,
  subscribeToAccessibility,
  updateAccessibilitySettings,
} from '../model/accessibility-store'

/**
 * The accessibility settings. A setting the operating system already asks for (reduce motion, more contrast) shows
 * as on and locked, with the reason, instead of a switch that would seem to do nothing.
 */
export function AccessibilityOptions() {
  const { t } = useI18n()
  const settings = useSyncExternalStore(subscribeToAccessibility, getAccessibilitySettings)
  const osReducedMotion = useMediaQuery(OS_REDUCED_MOTION_QUERY)
  const osMoreContrast = useMediaQuery(OS_MORE_CONTRAST_QUERY)
  const textSizes: ReadonlyArray<{ value: TextSize; label: string }> = [
    { value: 'default', label: t.accessibility.textSizeDefault },
    { value: 'large', label: t.accessibility.textSizeLarge },
    { value: 'larger', label: t.accessibility.textSizeLarger },
  ]

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <NativeSwitch
          label={t.accessibility.reduceMotion}
          description={osReducedMotion ? t.accessibility.setByDevice : t.accessibility.reduceMotionHint}
          checked={settings.reduceMotion || osReducedMotion}
          disabled={osReducedMotion}
          onChange={(reduceMotion) => updateAccessibilitySettings({ reduceMotion })}
        />
        <NativeSwitch
          label={t.accessibility.highContrast}
          description={osMoreContrast ? t.accessibility.setByDevice : t.accessibility.highContrastHint}
          checked={settings.highContrast || osMoreContrast}
          disabled={osMoreContrast}
          onChange={(highContrast) => updateAccessibilitySettings({ highContrast })}
        />
        <NativeSwitch
          label={t.accessibility.dyslexiaFont}
          description={t.accessibility.dyslexiaFontHint}
          checked={settings.dyslexiaFont}
          onChange={(dyslexiaFont) => updateAccessibilitySettings({ dyslexiaFont })}
        />
        <NativeSwitch
          label={t.accessibility.textSpacing}
          description={t.accessibility.textSpacingHint}
          checked={settings.textSpacing}
          onChange={(textSpacing) => updateAccessibilitySettings({ textSpacing })}
        />
      </div>

      <div className="space-y-2 border-t border-border px-2 pt-4">
        <p aria-hidden="true" className="text-sm font-semibold text-foreground">
          {t.accessibility.textSize}
        </p>
        <SegmentedControl
          label={t.accessibility.textSize}
          options={textSizes}
          value={settings.textSize}
          onChange={(textSize) => updateAccessibilitySettings({ textSize })}
        />
      </div>

      <div className="border-t border-border pt-3">
        <Button
          type="button"
          variant="ghost"
          className="min-h-11 w-full"
          onClick={() => {
            resetAccessibilitySettings()
            announce(t.accessibility.resetDone)
          }}
        >
          <RotateCcw aria-hidden="true" />
          {t.accessibility.reset}
        </Button>
      </div>
    </div>
  )
}
