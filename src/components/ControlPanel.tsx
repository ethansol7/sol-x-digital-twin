import { Lightbulb, Palette, Pencil, Power, SlidersHorizontal } from 'lucide-react'
import { colorPresetList, colorPresets } from '../config/colorPresets'
import { getModuleDefinition } from '../config/moduleRegistry'
import type { SolColorId, SolModule } from '../types/solx'

interface ControlPanelProps {
  module?: SolModule
  onPowerChange: (moduleId: string, isOn: boolean) => void
  onBrightnessChange: (moduleId: string, brightness: number) => void
  onColorChange: (moduleId: string, color: SolColorId) => void
  onRename: (moduleId: string, name: string) => void
}

export function ControlPanel({
  module,
  onPowerChange,
  onBrightnessChange,
  onColorChange,
  onRename,
}: ControlPanelProps) {
  if (!module) {
    return (
      <aside className="control-panel">
        <div className="empty-selection">No module selected</div>
      </aside>
    )
  }

  const definition = getModuleDefinition(module.type)
  const isOn = module.state === 'on'
  const brightness = module.brightness ?? 0
  const currentColor = module.color ?? definition.defaultColor ?? 'translucent_white'

  return (
    <aside className="control-panel" aria-label="Selected module controls">
      <div className="module-kicker">
        <span className="module-dot" style={{ background: definition.accentColor }} />
        {definition.kind}
      </div>
      <div className="module-title-row">
        <div>
          <h2>{module.name || definition.label}</h2>
          <p>{module.type}</p>
        </div>
        <button
          type="button"
          className={`power-toggle ${isOn ? 'is-on' : ''}`}
          disabled={!definition.canLight}
          role="switch"
          aria-checked={isOn}
          onClick={() => onPowerChange(module.id, !isOn)}
        >
          <Power size={17} aria-hidden="true" />
          <span>{isOn ? 'On' : 'Off'}</span>
        </button>
      </div>

      {!definition.canLight ? (
        <div className="passive-card">
          <Lightbulb size={18} aria-hidden="true" />
          <span>Divider detected</span>
        </div>
      ) : (
        <div className="control-stack">
          <label className="rename-field">
            <span>
              <Pencil size={15} aria-hidden="true" />
              Name
            </span>
            <input
              type="text"
              value={module.name ?? ''}
              placeholder={definition.label}
              onChange={(event) => onRename(module.id, event.target.value)}
            />
          </label>
          <label className="slider-field">
            <span>
              <SlidersHorizontal size={15} aria-hidden="true" />
              Brightness
              <strong>{brightness}%</strong>
            </span>
            <input
              type="range"
              min="0"
              max="100"
              value={brightness}
              onInput={(event) => onBrightnessChange(module.id, Number(event.currentTarget.value))}
            />
          </label>
          <label className="select-field">
            <span>
              <Palette size={15} aria-hidden="true" />
              {definition.kind === 'base' ? 'Base color' : 'Module color'}
            </span>
            <select value={currentColor} onChange={(event) => onColorChange(module.id, event.target.value as SolColorId)}>
              {colorPresetList.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
            </select>
            <div className="color-preview" aria-hidden="true">
              {colorPresetList.map((preset) => (
                <span
                  key={preset.id}
                  className={preset.id === currentColor ? 'is-selected' : ''}
                  style={{ background: colorPresets[preset.id].swatch }}
                />
              ))}
            </div>
          </label>
        </div>
      )}
    </aside>
  )
}
