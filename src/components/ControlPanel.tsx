import { Lightbulb, Palette, Pencil, Power, SlidersHorizontal } from 'lucide-react'
import { getModuleDefinition } from '../config/moduleRegistry'
import type { SolModule } from '../types/solx'

interface ControlPanelProps {
  module?: SolModule
  onPowerChange: (moduleId: string, isOn: boolean) => void
  onBrightnessChange: (moduleId: string, brightness: number) => void
  onColorChange: (moduleId: string, color: string) => void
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
          <label className="color-field">
            <span>
              <Palette size={15} aria-hidden="true" />
              Color
            </span>
            <input
              type="color"
              value={module.color ?? definition.defaultColor ?? '#ffe6b8'}
              onChange={(event) => onColorChange(module.id, event.target.value)}
            />
          </label>
        </div>
      )}
    </aside>
  )
}
