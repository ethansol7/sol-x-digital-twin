import type { ModuleKind, SolModule } from '../types/solx'

const publicBasePath = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`

export interface ModuleDefinitionBase {
  type: string
  label: string
  kind: ModuleKind
  modelFile: string
  height: number
  radiusTop: number
  radiusBottom: number
  accentColor: string
  canLight: boolean
  defaultBrightness?: number
  defaultColor?: string
  modelScale?: [number, number, number]
  yOffset?: number
}

export interface ModuleDefinition extends ModuleDefinitionBase {
  modelPath: string
}

export interface StackEntry {
  module: SolModule
  definition: ModuleDefinition
  bottom: number
  centerY: number
  top: number
  index: number
}

export const coreModuleDefinitions: Record<string, ModuleDefinitionBase> = {
  SOLX_BASE: {
    type: 'SOLX_BASE',
    label: 'SOL X Base',
    kind: 'base',
    modelFile: 'base.glb',
    height: 0.42,
    radiusTop: 0.78,
    radiusBottom: 0.92,
    accentColor: '#9dd8ff',
    canLight: true,
    defaultBrightness: 80,
    defaultColor: '#ffe6b8',
  },
  S01: {
    type: 'S01',
    label: 'S01 Shade',
    kind: 'shade',
    modelFile: 'shade_s01.glb',
    height: 0.78,
    radiusTop: 0.64,
    radiusBottom: 0.68,
    accentColor: '#a5edff',
    canLight: true,
    defaultBrightness: 68,
    defaultColor: '#fff1d1',
  },
  S02: {
    type: 'S02',
    label: 'S02 Shade',
    kind: 'shade',
    modelFile: 'shade_s02.glb',
    height: 0.88,
    radiusTop: 0.72,
    radiusBottom: 0.62,
    accentColor: '#c5b7ff',
    canLight: true,
    defaultBrightness: 72,
    defaultColor: '#ffe7bc',
  },
  S03: {
    type: 'S03',
    label: 'S03 Shade',
    kind: 'shade',
    modelFile: 'shade_s03.glb',
    height: 0.68,
    radiusTop: 0.58,
    radiusBottom: 0.78,
    accentColor: '#92f1d7',
    canLight: true,
    defaultBrightness: 64,
    defaultColor: '#fff6df',
  },
  S04: {
    type: 'S04',
    label: 'S04 Shade',
    kind: 'shade',
    modelFile: 'shade_s04.glb',
    height: 1.02,
    radiusTop: 0.66,
    radiusBottom: 0.66,
    accentColor: '#ffd08a',
    canLight: true,
    defaultBrightness: 76,
    defaultColor: '#ffdca4',
  },
  DIVIDER: {
    type: 'DIVIDER',
    label: 'Divider Connector',
    kind: 'divider',
    modelFile: 'divider.glb',
    height: 0.18,
    radiusTop: 0.7,
    radiusBottom: 0.7,
    accentColor: '#d9e1e7',
    canLight: false,
  },
}

export const requiredModelFiles = Object.values(coreModuleDefinitions).map((definition) => ({
  type: definition.type,
  label: definition.label,
  fileName: definition.modelFile,
  publicPath: `/models/${definition.modelFile}`,
}))

export function resolveModelPath(modelFile: string) {
  return `${publicBasePath}models/${modelFile}`
}

export function getModuleDefinition(type: string): ModuleDefinition {
  const definition = coreModuleDefinitions[type] ?? createFutureModuleDefinition(type)

  return {
    ...definition,
    modelPath: resolveModelPath(definition.modelFile),
  }
}

export function getStackEntries(modules: SolModule[]) {
  let cursor = 0

  return modules.map<StackEntry>((module, index) => {
    const definition = getModuleDefinition(module.type)
    const bottom = cursor
    const top = bottom + definition.height
    cursor = top

    return {
      module,
      definition,
      bottom,
      centerY: bottom + definition.height / 2,
      top,
      index,
    }
  })
}

export function getStackHeight(modules: SolModule[]) {
  return getStackEntries(modules).reduce((height, entry) => Math.max(height, entry.top), 0)
}

function createFutureModuleDefinition(type: string): ModuleDefinitionBase {
  const safeName = type.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')

  return {
    type,
    label: type.replace(/_/g, ' '),
    kind: 'future',
    modelFile: `${safeName || 'future_module'}.glb`,
    height: 0.72,
    radiusTop: 0.64,
    radiusBottom: 0.64,
    accentColor: '#b9e8ff',
    canLight: true,
    defaultBrightness: 60,
    defaultColor: '#fff0cc',
  }
}
