import { Bluetooth, Database, Play, Sparkles } from 'lucide-react'
import { colorPresets } from '../config/colorPresets'
import type { BluetoothConnectionState } from '../hooks/useBleLamp'
import type { BaseProfile } from '../types/solx'

interface LandingScreenProps {
  connectionState: BluetoothConnectionState
  isBluetoothSupported: boolean
  baseProfiles: BaseProfile[]
  onConnect: () => void
  onSimulation: () => void
  onOpenBase: (baseId: string) => void
}

export function LandingScreen({
  connectionState,
  isBluetoothSupported,
  baseProfiles,
  onConnect,
  onSimulation,
  onOpenBase,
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
        <p className="patent-note">Patent Pending</p>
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
        {baseProfiles.length > 0 && (
          <div className="registered-bases">
            <div className="registered-heading">
              <Database size={16} aria-hidden="true" />
              Registered bases
            </div>
            <div className="registered-list">
              {baseProfiles.map((profile) => (
                <button key={profile.id} type="button" onClick={() => onOpenBase(profile.id)}>
                  <span className="registered-swatch" style={{ background: colorPresets[profile.color].swatch }} />
                  <span>
                    <strong>{profile.name}</strong>
                    <small>{profile.id}</small>
                  </span>
                </button>
              ))}
            </div>
          </div>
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
