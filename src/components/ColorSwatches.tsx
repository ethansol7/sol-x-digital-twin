import { colorPresetList } from '../config/colorPresets'
import type { SolColorId } from '../types/solx'

interface ColorSwatchesProps {
  value: SolColorId
  onChange: (color: SolColorId) => void
  label?: string
}

export function ColorSwatches({ value, onChange, label = 'Color' }: ColorSwatchesProps) {
  return (
    <div className="swatch-field">
      <span>{label}</span>
      <div className="swatch-row" role="radiogroup" aria-label={label}>
        {colorPresetList.map((preset) => (
          <button
            key={preset.id}
            type="button"
            role="radio"
            aria-checked={preset.id === value}
            className={`color-swatch ${preset.id === value ? 'is-selected' : ''}`}
            style={{ background: preset.swatch }}
            title={preset.label}
            data-tooltip={preset.label}
            onClick={() => onChange(preset.id)}
          >
            <span className="sr-only">{preset.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
