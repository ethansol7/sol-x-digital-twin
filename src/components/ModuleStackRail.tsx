import { Box, CircleDot, Layers3 } from 'lucide-react'
import { colorPresets } from '../config/colorPresets'
import { getModuleDefinition } from '../config/moduleRegistry'
import type { SolModule } from '../types/solx'

interface ModuleStackRailProps {
  modules: SolModule[]
  selectedModuleId?: string
  onSelectModule: (moduleId: string) => void
}

export function ModuleStackRail({ modules, selectedModuleId, onSelectModule }: ModuleStackRailProps) {
  return (
    <nav className="stack-rail" aria-label="Current module stack">
      <div className="panel-heading">
        <Layers3 size={17} aria-hidden="true" />
        <span>Module stack</span>
      </div>
      <ol>
        {modules.map((module, index) => {
          const definition = getModuleDefinition(module.type)
          const isSelected = selectedModuleId === module.id

          return (
            <li key={module.id}>
              <button
                type="button"
                className={`stack-item ${isSelected ? 'is-selected' : ''}`}
                onClick={() => onSelectModule(module.id)}
              >
                <span className="stack-index">{index + 1}</span>
                <span
                  className="stack-swatch"
                  style={{ background: module.color ? colorPresets[module.color].swatch : definition.accentColor }}
                >
                  {definition.canLight ? <CircleDot size={13} aria-hidden="true" /> : <Box size={13} aria-hidden="true" />}
                </span>
                <span className="stack-copy">
                  <strong>{module.name || definition.label}</strong>
                  <small>
                    {definition.canLight ? `${module.brightness ?? 0}% ${module.state}` : 'passive'}
                    {module.color ? ` | ${colorPresets[module.color].label.replace('Translucent ', '')}` : ''}
                  </small>
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
