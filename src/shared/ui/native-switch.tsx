import { Check } from 'lucide-react'
import { useId } from 'react'

interface NativeSwitchProps {
  label: string
  /** Shown under the label and announced after it (`aria-describedby`). */
  description: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
}

/**
 * An on/off setting built on a native checkbox with `role="switch"`: Space toggles it, screen readers announce
 * "switch, on/off", and the whole row is clickable. Its name is the label alone; the hint is its description. The state shows as position and a check mark, not colour alone
 * (1.4.1). In forced-colours mode the native checkbox is shown instead of the drawn track.
 */
export function NativeSwitch({ label, description, checked, onChange, disabled = false }: NativeSwitchProps) {
  const labelId = useId()
  const descriptionId = useId()

  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl px-2 py-2 hover:bg-muted has-disabled:cursor-default has-disabled:hover:bg-transparent">
      <span className="min-w-0">
        <span id={labelId} className="block text-sm font-medium text-foreground">
          {label}
        </span>
        <span id={descriptionId} className="block text-xs text-muted-foreground">
          {description}
        </span>
      </span>
      <span className="group relative inline-flex h-6 w-11 shrink-0">
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          disabled={disabled}
          aria-labelledby={labelId}
          aria-describedby={descriptionId}
          onChange={(event) => onChange(event.target.checked)}
          className="peer absolute inset-0 z-10 size-full cursor-pointer appearance-none rounded-full disabled:cursor-default forced-colors:static forced-colors:appearance-auto"
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full border border-input bg-muted transition-colors group-has-checked:border-primary group-has-checked:bg-primary group-has-disabled:opacity-60 forced-colors:hidden"
        />
        <span
          aria-hidden="true"
          className="absolute top-0.5 left-0.5 grid size-5 place-items-center rounded-full bg-foreground text-primary transition-transform group-has-checked:translate-x-5 group-has-checked:bg-primary-foreground group-has-disabled:opacity-60 forced-colors:hidden"
        >
          <Check className="hidden size-3.5 group-has-checked:block" strokeWidth={3} />
        </span>
      </span>
    </label>
  )
}
