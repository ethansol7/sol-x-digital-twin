import { ChevronDown, ChevronUp, Code2, RotateCcw } from 'lucide-react'
import { useRef } from 'react'
import { BLE_CONFIG, BLE_NOTES } from '../config/bluetooth'

interface DeveloperPanelProps {
  isOpen: boolean
  rawJson: string
  logs: string[]
  canSimulate: boolean
  onToggle: () => void
  onAddSimulatedModule: (type: string) => void
  onResetSimulation: () => void
  onRemoveTopModule: () => void
  onApplyRawJson: (rawJson: string) => boolean
}

const simulatedTypes = ['SOLX_BASE', 'S01', 'S02', 'S03', 'S04', 'DIVIDER']

export function DeveloperPanel({
  isOpen,
  rawJson,
  logs,
  canSimulate,
  onToggle,
  onAddSimulatedModule,
  onResetSimulation,
  onRemoveTopModule,
  onApplyRawJson,
}: DeveloperPanelProps) {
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
            <div className="sim-buttons">
              {simulatedTypes.map((type) => (
                <button key={type} type="button" onClick={() => onAddSimulatedModule(type)} disabled={!canSimulate}>
                  {type === 'SOLX_BASE' ? 'base' : type}
                </button>
              ))}
              <button type="button" onClick={onRemoveTopModule} disabled={!canSimulate}>
                remove top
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
