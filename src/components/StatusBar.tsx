import { BatteryCharging, BatteryMedium, BluetoothConnected, Power, RefreshCw, Rotate3D, WifiOff } from 'lucide-react'
import type { BluetoothConnectionState } from '../hooks/useBleLamp'
import type { SolPowerStatus } from '../types/solx'

interface StatusBarProps {
  mode: 'simulation' | 'bluetooth'
  connectionState: BluetoothConnectionState
  deviceName?: string
  powerStatus?: SolPowerStatus
  idleRotation: boolean
  onRefresh: () => void
  onToggleIdleRotation: () => void
}

export function StatusBar({
  mode,
  connectionState,
  deviceName,
  powerStatus,
  idleRotation,
  onRefresh,
  onToggleIdleRotation,
}: StatusBarProps) {
  const connectionLabel =
    mode === 'simulation'
      ? 'Simulation'
      : connectionState === 'connected'
        ? deviceName ?? 'Connected'
        : connectionState === 'unsupported'
          ? 'Unsupported'
          : connectionState

  return (
    <header className="status-bar">
      <div className="status-brand">
        <span className="wordmark">SOL X</span>
        <span className="status-chip patent-chip">Patent Pending</span>
        <span className="status-chip">
          {mode === 'simulation' ? <Power size={15} aria-hidden="true" /> : <BluetoothConnected size={15} aria-hidden="true" />}
          {connectionLabel}
        </span>
      </div>
      <div className="status-actions">
        <span className="power-chip">
          {powerStatus?.charging ? <BatteryCharging size={15} aria-hidden="true" /> : <BatteryMedium size={15} aria-hidden="true" />}
          {formatPower(powerStatus)}
        </span>
        <button type="button" className="icon-action" onClick={onToggleIdleRotation} aria-pressed={idleRotation}>
          <Rotate3D size={17} aria-hidden="true" />
          <span>{idleRotation ? 'Idle on' : 'Idle off'}</span>
        </button>
        <button type="button" className="icon-action" onClick={onRefresh}>
          {connectionState === 'unsupported' ? <WifiOff size={17} aria-hidden="true" /> : <RefreshCw size={17} aria-hidden="true" />}
          <span>Refresh</span>
        </button>
      </div>
    </header>
  )
}

function formatPower(powerStatus?: SolPowerStatus) {
  if (!powerStatus) {
    return 'Power ready'
  }

  if (typeof powerStatus.batteryLevel === 'number') {
    return `${Math.round(powerStatus.batteryLevel)}% ${powerStatus.source ?? 'power'}`
  }

  return powerStatus.source ?? 'Power ready'
}
