import { normalizeSolColor } from '../config/colorPresets'
import { canonicalizeModuleType, getModuleDefinition } from '../config/moduleRegistry'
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
      baseId: typeof parsed.baseId === 'string' ? parsed.baseId : modules.find((module) => getModuleDefinition(module.type).kind === 'base')?.id,
      modules,
      power: isRecord(parsed.power) ? normalizePower(parsed.power) : undefined,
      timestamp: typeof parsed.timestamp === 'number' ? parsed.timestamp : Date.now(),
    }
  } catch {
    return null
  }
}

export function createDefaultModules(baseId = 'base_001'): SolModule[] {
  return [
    {
      id: baseId,
      type: 'BASE',
      state: 'on',
      brightness: 80,
      color: 'translucent_white',
      name: 'Base',
    },
  ]
}

export function createSimulatedModule(
  type: string,
  index: number,
  options?: Partial<Pick<SolModule, 'color' | 'state' | 'brightness' | 'name'>>,
): SolModule {
  const normalizedType = canonicalizeModuleType(type)
  const definition = getModuleDefinition(normalizedType)
  const id = normalizedType === 'BASE' ? `base_${String(index).padStart(3, '0')}` : `module_${String(index).padStart(3, '0')}`
  const state = definition.canLight ? options?.state ?? 'on' : 'passive'

  return {
    id,
    type: normalizedType,
    state,
    brightness: definition.canLight ? options?.brightness ?? definition.defaultBrightness : undefined,
    color: options?.color ?? definition.defaultColor,
    name: normalizedType === 'BASE' ? options?.name ?? 'Base' : options?.name,
  }
}

export function createExamplePayload(): SolLampPayload {
  return {
    baseId: 'base_001',
    modules: [
      { id: 'base_001', type: 'BASE', state: 'on', brightness: 80, color: 'translucent_white', name: 'Prototype Base' },
      { id: 'module_001', type: 'S02', state: 'on', brightness: 70, color: 'translucent_amber' },
      { id: 'module_002', type: 'DIVIDER', state: 'passive' },
      { id: 'module_003', type: 'S03', state: 'off', brightness: 0, color: 'translucent_gray' },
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

  const type = typeof moduleCandidate.type === 'string' ? canonicalizeModuleType(moduleCandidate.type) : undefined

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
    color: normalizeSolColor(moduleCandidate.color) ?? definition.defaultColor,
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
