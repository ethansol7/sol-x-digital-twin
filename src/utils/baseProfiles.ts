import { isSolColorId } from '../config/colorPresets'
import type { BaseProfile, SolColorId } from '../types/solx'

const STORAGE_KEY = 'solx.baseProfiles.v1'

export function loadBaseProfiles(): BaseProfile[] {
  try {
    const rawValue = window.localStorage.getItem(STORAGE_KEY)
    const parsed: unknown = rawValue ? JSON.parse(rawValue) : []

    return Array.isArray(parsed) ? parsed.flatMap((candidate) => normalizeBaseProfile(candidate)) : []
  } catch {
    return []
  }
}

export function saveBaseProfiles(profiles: BaseProfile[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles))
}

export function clearBaseProfiles() {
  window.localStorage.removeItem(STORAGE_KEY)
}

export function upsertBaseProfile(
  profiles: BaseProfile[],
  nextProfile: Omit<BaseProfile, 'updatedAt'> & { updatedAt?: number },
) {
  const profile: BaseProfile = {
    ...nextProfile,
    updatedAt: nextProfile.updatedAt ?? Date.now(),
  }
  const existingIndex = profiles.findIndex((candidate) => candidate.id === profile.id)

  if (existingIndex === -1) {
    return [...profiles, profile]
  }

  return profiles.map((candidate, index) => (index === existingIndex ? profile : candidate))
}

export function setStoredModuleColor(
  profiles: BaseProfile[],
  baseId: string,
  moduleId: string,
  color: SolColorId,
) {
  return profiles.map((profile) =>
    profile.id === baseId
      ? {
          ...profile,
          moduleColors: {
            ...profile.moduleColors,
            [moduleId]: color,
          },
          updatedAt: Date.now(),
        }
      : profile,
  )
}

function normalizeBaseProfile(candidate: unknown): BaseProfile[] {
  if (!isRecord(candidate)) {
    return []
  }

  const id = typeof candidate.id === 'string' ? candidate.id : undefined
  const name = typeof candidate.name === 'string' ? candidate.name : undefined
  const color = isSolColorId(candidate.color) ? candidate.color : undefined

  if (!id || !name || !color) {
    return []
  }

  const moduleColors = isRecord(candidate.moduleColors)
    ? Object.fromEntries(
        Object.entries(candidate.moduleColors).filter((entry): entry is [string, SolColorId] => isSolColorId(entry[1])),
      )
    : {}

  return [
    {
      id,
      name,
      color,
      moduleColors,
      updatedAt: typeof candidate.updatedAt === 'number' ? candidate.updatedAt : Date.now(),
    },
  ]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
