import { useId } from 'react'
import { NativeSelect } from '@/shared/ui/native-select'
import type { FilterOption } from '../model/filter-options'

interface FilterSelectProps<T extends string | number> {
  label: string
  /** The first option, which clears this filter. */
  anyLabel: string
  value: T | null
  options: ReadonlyArray<FilterOption<T>>
  onChange: (value: T | null) => void
  /** Shown under the select and announced with it. */
  hint?: string
}

/** One filter of the drawer: a native select whose first option means "any". */
export function FilterSelect<T extends string | number>({ label, anyLabel, value, options, onChange, hint }: FilterSelectProps<T>) {
  const id = useId()
  const hintId = useId()

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-foreground">
        {label}
      </label>
      <NativeSelect
        id={id}
        containerClassName="w-full"
        className="h-11 rounded-xl bg-card text-foreground"
        value={value ?? ''}
        aria-describedby={hint ? hintId : undefined}
        onChange={(event) => onChange(options.find((option) => String(option.value) === event.target.value)?.value ?? null)}
      >
        <option value="">{anyLabel}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </NativeSelect>
      {hint && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  )
}
