import { getModuleDefinition } from '../config/moduleRegistry'
import type { ModuleState, SolLampPayload, SolModule } from '../types/solx'

export function parseLampMessage(rawMessage: string): SolLampPayload | null {
  try {
    const parsed: unknown = JSON.parse(rawMessage)

    if (!isRecord(parsed) || !Array.isArray(parsed.modules)) {
      return null
    }

    const modules = parsed.modules.flatMap((moduleCandidate, index) => {
      const normalized = normalizeModule(moduleCandidate, index)
      return normalized ? [normalized] : []
    })

    if (modules.length === 0) {
      return null
    }

    return {
      modules,
      power: isRecord(parsed.power) ? normalizePower(parsed.power) : undefined,
      timestamp: typeof parsed.timestamp === 'number' ? parsed.timestamp : Date.now(),
    }
  } catch {
    return null
  }
}

export function createDefaultModules(): SolModule[] {
  return [
    {
      id: 'base',
      type: 'SOLX_BASE',
      state: 'on',
      brightness: 80,
      color: '#ffe6b8',
      name: 'Base',
    },
  ]
}

export function createSimulatedModule(type: string, index: number): SolModule {
  const definition = getModuleDefinition(type)
  const id = type === 'SOLX_BASE' ? 'base' : `module_${index}`

  return {
    id,
    type,
    state: definition.canLight ? 'on' : 'passive',
    brightness: definition.canLight ? definition.defaultBrightness : undefined,
    color: definition.canLight ? definition.defaultColor : undefined,
    name: type === 'SOLX_BASE' ? 'Base' : undefined,
  }
}

export function createExamplePayload(): SolLampPayload {
  return {
    modules: [
      { id: 'base', type: 'SOLX_BASE', state: 'on', brightness: 80, color: '#ffe6b8', name: 'Base' },
      { id: 'module_1', type: 'S02', state: 'on', brightness: 70, color: '#ffdfaa' },
      { id: 'module_2', type: 'DIVIDER', state: 'passive' },
      { id: 'module_3', type: 'S03', state: 'off', brightness: 0, color: '#fff2d6' },
    ],
    power: {
      source: 'battery',
      batteryLevel: 86,
      charging: false,
    },
    timestamp: Date.now(),
  }
}

export function stringifyLampPayload(payload: SolLampPayload) {
  return JSON.stringify(payload, null, 2)
}

function normalizeModule(moduleCandidate: unknown, index: number): SolModule | null {
  if (!isRecord(moduleCandidate)) {
    return null
  }

  const type = typeof moduleCandidate.type === 'string' ? moduleCandidate.type : undefined

  if (!type) {
    return null
  }

  const definition = getModuleDefinition(type)
  const state = normalizeState(moduleCandidate.state, definition.canLight)
  const brightness =
    typeof moduleCandidate.brightness === 'number'
      ? clamp(Math.round(moduleCandidate.brightness), 0, 100)
      : definition.canLight
        ? definition.defaultBrightness
        : undefined

  return {
    id: typeof moduleCandidate.id === 'string' ? moduleCandidate.id : `module_${index}`,
    type,
    state,
    brightness,
    color: typeof moduleCandidate.color === 'string' ? moduleCandidate.color : definition.defaultColor,
    name: typeof moduleCandidate.name === 'string' ? moduleCandidate.name : undefined,
  }
}

function normalizeState(value: unknown, canLight: boolean): ModuleState {
  if (!canLight) {
    return 'passive'
  }

  if (value === 'off') {
    return 'off'
  }

  return 'on'
}

function normalizePower(power: Record<string, unknown>) {
  return {
    source: typeof power.source === 'string' ? power.source : undefined,
    batteryLevel: typeof power.batteryLevel === 'number' ? clamp(power.batteryLevel, 0, 100) : undefined,
    charging: typeof power.charging === 'boolean' ? power.charging : undefined,
    voltage: typeof power.voltage === 'number' ? power.voltage : undefined,
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
