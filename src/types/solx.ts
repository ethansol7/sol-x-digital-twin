export type ModuleKind = 'base' | 'shade' | 'divider' | 'future'

export type ModuleState = 'on' | 'off' | 'passive'

export type SolColorId = 'translucent_amber' | 'translucent_gray' | 'translucent_white'

export type ModuleType = 'BASE' | 'SOLX_BASE' | 'S01' | 'S02' | 'S03' | 'S04' | 'DIVIDER' | string

export interface SolModule {
  id: string
  type: ModuleType
  state: ModuleState
  brightness?: number
  color?: SolColorId
  name?: string
}

export interface SolPowerStatus {
  source?: 'usb' | 'battery' | 'dc' | 'unknown' | string
  batteryLevel?: number
  charging?: boolean
  voltage?: number
}

export interface SolLampPayload {
  baseId?: string
  modules: SolModule[]
  power?: SolPowerStatus
  timestamp?: number
}

export interface SolCommand {
  target: string
  command: 'power' | 'setBrightness' | 'setColor' | 'setBaseColor' | 'rename' | 'refresh' | string
  value?: boolean | number | string | Record<string, unknown>
}

export interface BaseProfile {
  id: string
  name: string
  color: SolColorId
  moduleColors: Record<string, SolColorId>
  updatedAt: number
}
