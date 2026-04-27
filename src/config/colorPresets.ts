import type { SolColorId } from '../types/solx'

export interface SolColorPreset {
  id: SolColorId
  label: string
  swatch: string
  tint: string
  emissive: string
  glow: string
  opacity: number
  roughness: number
  metalness: number
  transmission: number
}

export const colorPresets: Record<SolColorId, SolColorPreset> = {
  translucent_amber: {
    id: 'translucent_amber',
    label: 'Translucent Amber',
    swatch: '#f3b55e',
    tint: '#f6bf72',
    emissive: '#ffc978',
    glow: '#ffdca6',
    opacity: 0.58,
    roughness: 0.18,
    metalness: 0.02,
    transmission: 0.48,
  },
  translucent_gray: {
    id: 'translucent_gray',
    label: 'Translucent Gray',
    swatch: '#aab4bc',
    tint: '#b9c3cb',
    emissive: '#d7e0e6',
    glow: '#ecf4f7',
    opacity: 0.52,
    roughness: 0.24,
    metalness: 0.06,
    transmission: 0.42,
  },
  translucent_white: {
    id: 'translucent_white',
    label: 'Translucent White',
    swatch: '#f7fbff',
    tint: '#f7fbff',
    emissive: '#fff4dd',
    glow: '#fff8e8',
    opacity: 0.5,
    roughness: 0.16,
    metalness: 0.01,
    transmission: 0.55,
  },
}

export const colorPresetList = Object.values(colorPresets)

export function isSolColorId(value: unknown): value is SolColorId {
  return typeof value === 'string' && value in colorPresets
}

export function normalizeSolColor(value: unknown): SolColorId | undefined {
  return isSolColorId(value) ? value : undefined
}

export function getColorPreset(value?: SolColorId) {
  return value ? colorPresets[value] : undefined
}
