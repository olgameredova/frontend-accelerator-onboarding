import { useId } from 'react'
import type { SessionFilter } from './types.ts'

const OPTIONS: ReadonlyArray<{ value: SessionFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'scheduled', label: 'Scheduled' },
]

interface StatusFilterProps {
  value: SessionFilter
  onChange: (value: SessionFilter) => void
}

export function StatusFilter({ value, onChange }: StatusFilterProps) {
  const groupName = useId()

  return (
    <fieldset className="status-filter">
      <legend className="visually-hidden">Status</legend>
      {OPTIONS.map((option) => (
        <label key={option.value} className="status-filter__option">
          <input
            className="status-filter__input"
            type="radio"
            name={groupName}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </fieldset>
  )
}
