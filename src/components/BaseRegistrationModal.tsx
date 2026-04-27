import { useState } from 'react'
import { colorPresetList } from '../config/colorPresets'
import type { SolColorId } from '../types/solx'

interface BaseRegistrationModalProps {
  baseId: string
  suggestedName: string
  suggestedColor: SolColorId
  onRegister: (profile: { id: string; name: string; color: SolColorId }) => void
}

export function BaseRegistrationModal({
  baseId,
  suggestedName,
  suggestedColor,
  onRegister,
}: BaseRegistrationModalProps) {
  const [name, setName] = useState(suggestedName)
  const [color, setColor] = useState<SolColorId>(suggestedColor)

  return (
    <div className="modal-scrim" role="presentation">
      <section className="registration-modal" aria-labelledby="registration-title">
        <div className="module-kicker">
          <span className="module-dot" style={{ background: colorPresetList.find((preset) => preset.id === color)?.swatch }} />
          new base
        </div>
        <h2 id="registration-title">Register this SOL X base</h2>
        <p>Give this physical base a name and color so the digital twin remembers it next time.</p>
        <label className="rename-field">
          <span>Base name</span>
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Studio Base" />
        </label>
        <label className="select-field">
          <span>Base color</span>
          <select value={color} onChange={(event) => setColor(event.target.value as SolColorId)}>
            {colorPresetList.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="primary-action"
          onClick={() => onRegister({ id: baseId, name: name.trim() || suggestedName, color })}
        >
          Save Base Profile
        </button>
      </section>
    </div>
  )
}
