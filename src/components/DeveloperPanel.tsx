import { ChevronDown, ChevronUp, Code2, RotateCcw } from 'lucide-react'
import { useRef, useState } from 'react'
import { BLE_CONFIG, BLE_NOTES } from '../config/bluetooth'
import { colorPresetList } from '../config/colorPresets'
import type { ModuleState, SolColorId } from '../types/solx'

export interface SimulatedModuleRequest {
  type: string
  color: SolColorId
  state: ModuleState
  brightness: number
}

interface DeveloperPanelProps {
  isOpen: boolean
  rawJson: string
  logs: string[]
  canSimulate: boolean
  selectedModuleId?: string
  onToggle: () => void
  onAddSimulatedModule: (request: SimulatedModuleRequest) => void
  onResetSimulation: () => void
  onRemoveTopModule: () => void
  onMoveSelectedModule: (direction: 'up' | 'down') => void
  onResetLocalStorage: () => void
  onApplyRawJson: (rawJson: string) => boolean
}

const simulatedTypes = ['BASE', 'S02', 'S03', 'DIVIDER']

export function DeveloperPanel({
  isOpen,
  rawJson,
  logs,
  canSimulate,
  selectedModuleId,
  onToggle,
  onAddSimulatedModule,
  onResetSimulation,
  onRemoveTopModule,
  onMoveSelectedModule,
  onResetLocalStorage,
  onApplyRawJson,
}: DeveloperPanelProps) {
  const [simType, setSimType] = useState('S02')
  const [simColor, setSimColor] = useState<SolColorId>('translucent_amber')
  const [simState, setSimState] = useState<ModuleState>('on')
  const [simBrightness, setSimBrightness] = useState(70)
  const isDivider = simType === 'DIVIDER'

  return (
    <section className={`developer-panel ${isOpen ? 'is-open' : ''}`}>
      <button type="button" className="developer-toggle" onClick={onToggle} aria-expanded={isOpen}>
        <Code2 size={17} aria-hidden="true" />
        Developer
        {isOpen ? <ChevronUp size={17} aria-hidden="true" /> : <ChevronDown size={17} aria-hidden="true" />}
      </button>

      {isOpen && (
        <div className="developer-body">
          <div className="debug-card">
            <h3>BLE UUID config</h3>
            <dl className="uuid-list">
              <div>
                <dt>Service</dt>
                <dd>{BLE_CONFIG.serviceUuid}</dd>
              </div>
              <div>
                <dt>Notify</dt>
                <dd>{BLE_CONFIG.moduleNotifyCharacteristicUuid}</dd>
              </div>
              <div>
                <dt>Write</dt>
                <dd>{BLE_CONFIG.commandWriteCharacteristicUuid}</dd>
              </div>
            </dl>
            <ul className="debug-notes">
              {BLE_NOTES.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>

          <RawJsonEditor rawJson={rawJson} onApplyRawJson={onApplyRawJson} />

          <div className="debug-card">
            <div className="debug-card-heading">
              <h3>Simulation modules</h3>
              <button type="button" onClick={onResetSimulation} disabled={!canSimulate}>
                <RotateCcw size={15} aria-hidden="true" />
                Reset
              </button>
            </div>
            <div className="sim-form">
              <label>
                Type
                <select value={simType} onChange={(event) => setSimType(event.target.value)}>
                  {simulatedTypes.map((type) => (
                    <option key={type} value={type}>
                      {type === 'BASE' ? 'Base' : type}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Color
                <select value={simColor} onChange={(event) => setSimColor(event.target.value as SolColorId)}>
                  {colorPresetList.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                State
                <select
                  value={isDivider ? 'passive' : simState}
                  disabled={isDivider}
                  onChange={(event) => setSimState(event.target.value as ModuleState)}
                >
                  <option value="on">on</option>
                  <option value="off">off</option>
                  <option value="passive">passive</option>
                </select>
              </label>
              <label>
                Brightness
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={simBrightness}
                  disabled={isDivider}
                  onChange={(event) => setSimBrightness(Number(event.target.value))}
                />
              </label>
            </div>
            <div className="sim-buttons">
              <button
                type="button"
                onClick={() =>
                  onAddSimulatedModule({
                    type: simType,
                    color: simColor,
                    state: isDivider ? 'passive' : simState,
                    brightness: simBrightness,
                  })
                }
                disabled={!canSimulate}
              >
                add module
              </button>
              <button type="button" onClick={onRemoveTopModule} disabled={!canSimulate}>
                remove top
              </button>
              <button type="button" onClick={() => onMoveSelectedModule('up')} disabled={!canSimulate || !selectedModuleId}>
                move up
              </button>
              <button type="button" onClick={() => onMoveSelectedModule('down')} disabled={!canSimulate || !selectedModuleId}>
                move down
              </button>
              <button type="button" onClick={onResetLocalStorage}>
                reset storage
              </button>
            </div>
          </div>

          <div className="debug-card log-card">
            <h3>BLE logs</h3>
            <div className="log-list" role="log">
              {logs.length ? logs.map((line) => <p key={line}>{line}</p>) : <p>No BLE activity yet.</p>}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

function RawJsonEditor({
  rawJson,
  onApplyRawJson,
}: {
  rawJson: string
  onApplyRawJson: (rawJson: string) => boolean
}) {
  const textAreaRef = useRef<HTMLTextAreaElement>(null)

  const handleApply = () => {
    onApplyRawJson(textAreaRef.current?.value ?? rawJson)
  }

  return (
    <div className="debug-card raw-json-card">
      <div className="debug-card-heading">
        <h3>Raw JSON</h3>
        <button type="button" onClick={handleApply}>
          Apply
        </button>
      </div>
      <textarea key={rawJson} ref={textAreaRef} defaultValue={rawJson} spellCheck={false} />
    </div>
  )
}
