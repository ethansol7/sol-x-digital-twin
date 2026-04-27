import type { ModuleKind, SolColorId, SolModule } from '../types/solx'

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
  defaultColor?: SolColorId
  modelScale?: [number, number, number]
  modelYOffset?: number
  availableNow?: boolean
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
  BASE: {
    type: 'BASE',
    label: 'SOL X Base',
    kind: 'base',
    modelFile: 'base.glb',
    height: 0.027,
    radiusTop: 0.076,
    radiusBottom: 0.076,
    accentColor: '#9dd8ff',
    canLight: true,
    defaultBrightness: 80,
    defaultColor: 'translucent_white',
    modelYOffset: -0.37346,
    availableNow: true,
  },
  SOLX_BASE: {
    type: 'SOLX_BASE',
    label: 'SOL X Base',
    kind: 'base',
    modelFile: 'base.glb',
    height: 0.027,
    radiusTop: 0.076,
    radiusBottom: 0.076,
    accentColor: '#9dd8ff',
    canLight: true,
    defaultBrightness: 80,
    defaultColor: 'translucent_white',
    modelYOffset: -0.37346,
    availableNow: true,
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
    defaultColor: 'translucent_white',
    availableNow: false,
  },
  S02: {
    type: 'S02',
    label: 'S02 Shade',
    kind: 'shade',
    modelFile: 'shade_s02.glb',
    height: 0.251,
    radiusTop: 0.076,
    radiusBottom: 0.076,
    accentColor: '#c5b7ff',
    canLight: true,
    defaultBrightness: 72,
    defaultColor: 'translucent_amber',
    modelYOffset: -0.08781,
    availableNow: true,
  },
  S03: {
    type: 'S03',
    label: 'S03 Shade',
    kind: 'shade',
    modelFile: 'shade_s03.glb',
    height: 0.178,
    radiusTop: 0.119,
    radiusBottom: 0.119,
    accentColor: '#92f1d7',
    canLight: true,
    defaultBrightness: 64,
    defaultColor: 'translucent_gray',
    modelYOffset: 0.2006,
    availableNow: true,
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
    defaultColor: 'translucent_white',
    availableNow: false,
  },
  DIVIDER: {
    type: 'DIVIDER',
    label: 'Divider Connector',
    kind: 'divider',
    modelFile: 'divider.glb',
    height: 0.012,
    radiusTop: 0.076,
    radiusBottom: 0.076,
    accentColor: '#d9e1e7',
    canLight: false,
    modelYOffset: -0.50113,
    availableNow: true,
  },
}

export const currentModelFiles = Object.values(coreModuleDefinitions)
  .filter((definition, index, definitions) => definition.availableNow && definitions.findIndex((item) => item.modelFile === definition.modelFile) === index)
  .map((definition) => ({
    type: definition.type,
    label: definition.label,
    fileName: definition.modelFile,
    publicPath: `/models/${definition.modelFile}`,
  }))

export const futureModelFiles = Object.values(coreModuleDefinitions)
  .filter((definition) => !definition.availableNow)
  .map((definition) => ({
    type: definition.type,
    label: definition.label,
    fileName: definition.modelFile,
    publicPath: `/models/${definition.modelFile}`,
  }))

export const requiredModelFiles = currentModelFiles

export const allModelFiles = Object.values(coreModuleDefinitions).map((definition) => ({
  type: definition.type,
  label: definition.label,
  fileName: definition.modelFile,
  publicPath: `/models/${definition.modelFile}`,
}))

export function resolveModelPath(modelFile: string) {
  return `${publicBasePath}models/${modelFile}`
}

export function getModuleDefinition(type: string): ModuleDefinition {
  const definition = coreModuleDefinitions[canonicalizeModuleType(type)] ?? createFutureModuleDefinition(type)

  return {
    ...definition,
    modelPath: resolveModelPath(definition.modelFile),
  }
}

export function canonicalizeModuleType(type: string) {
  return type === 'SOLX_BASE' ? 'BASE' : type
}

export function isBaseModule(module: SolModule) {
  return getModuleDefinition(module.type).kind === 'base'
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
    defaultColor: 'translucent_white',
    availableNow: false,
  }
}
