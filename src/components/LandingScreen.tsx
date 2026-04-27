import { Bluetooth, Play, Sparkles } from 'lucide-react'
import type { BluetoothConnectionState } from '../hooks/useBleLamp'

interface LandingScreenProps {
  connectionState: BluetoothConnectionState
  isBluetoothSupported: boolean
  onConnect: () => void
  onSimulation: () => void
}

export function LandingScreen({
  connectionState,
  isBluetoothSupported,
  onConnect,
  onSimulation,
}: LandingScreenProps) {
  const isConnecting = connectionState === 'scanning' || connectionState === 'connecting'

  return (
    <main className="landing-screen">
      <section className="landing-copy" aria-labelledby="landing-title">
        <div className="brand-pill">
          <Sparkles size={16} aria-hidden="true" />
          modular light system
        </div>
        <h1 id="landing-title">SOL X</h1>
        <p>Build the lamp in your hands. Watch its digital twin assemble in light.</p>
        <div className="landing-actions">
          <button
            type="button"
            className="primary-action"
            onClick={onConnect}
            disabled={!isBluetoothSupported || isConnecting}
          >
            <Bluetooth size={18} aria-hidden="true" />
            {isConnecting ? 'Connecting' : 'Connect to Lamp'}
          </button>
          <button type="button" className="secondary-action" onClick={onSimulation}>
            <Play size={18} aria-hidden="true" />
            Simulation Mode
          </button>
        </div>
        {!isBluetoothSupported && (
          <p className="support-note">This browser does not expose Web Bluetooth. Simulation mode is ready.</p>
        )}
      </section>
      <aside className="landing-product" aria-label="SOL X preview">
        <div className="preview-plinth">
          <div className="preview-lamp" aria-hidden="true">
            <span className="preview-shade preview-shade-top" />
            <span className="preview-divider" />
            <span className="preview-shade preview-shade-mid" />
            <span className="preview-base" />
          </div>
        </div>
      </aside>
    </main>
  )
}
