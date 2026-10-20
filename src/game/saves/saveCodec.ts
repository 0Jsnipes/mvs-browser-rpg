import { academyTrainingQuests } from '../../content/quests/academyTraining'
import { createInitialProfile, levelForExperience } from '../progression/progression'
import type { ProgressProfile } from '../progression/types'
import type { QuestDefinition, QuestProgress } from '../quests/types'

export const SAVE_KEY = 'mvs-browser-rpg:progress'
export const SAVE_VERSION = 1

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export type SaveLoadStatus = 'fresh' | 'loaded' | 'recovered' | 'unavailable' | 'unsupported'

export interface SaveLoadResult {
  profile: ProgressProfile
  status: SaveLoadStatus
  message?: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function normalizeQuestProgress(
  saved: unknown,
  fallback: QuestProgress,
  objectiveCount: number,
): QuestProgress {
  if (!isRecord(saved)) return fallback
  const statuses: QuestProgress['status'][] = ['locked', 'available', 'active', 'completed']
  const status = statuses.includes(saved.status as QuestProgress['status'])
    ? saved.status as QuestProgress['status']
    : fallback.status
  const objectiveIndex = typeof saved.objectiveIndex === 'number' && Number.isFinite(saved.objectiveIndex)
    ? Math.max(0, Math.min(objectiveCount, Math.floor(saved.objectiveIndex)))
    : 0
  return {
    status,
    objectiveIndex,
    rewardGranted: status === 'completed' || saved.rewardGranted === true,
  }
}

function normalizeProfile(saved: unknown, definitions: QuestDefinition[]): ProgressProfile | null {
  if (!isRecord(saved) || !isRecord(saved.attributes) || !isRecord(saved.quests)) return null
  if (typeof saved.xp !== 'number' || !Number.isFinite(saved.xp) || saved.xp < 0) return null
  const xp = Math.floor(saved.xp)
  const attributes = {} as ProgressProfile['attributes']
  for (const key of ['might', 'vitality', 'agility', 'will'] as const) {
    const value = saved.attributes[key]
    if (typeof value !== 'number' || !Number.isFinite(value)) return null
    attributes[key] = Math.max(1, Math.min(100, Math.floor(value)))
  }

  const defaults = createInitialProfile(definitions)
  const quests = { ...defaults.quests }
  for (const definition of definitions) {
    quests[definition.id] = normalizeQuestProgress(
      saved.quests[definition.id],
      defaults.quests[definition.id],
      definition.objectives.length,
    )
  }

  return {
    level: levelForExperience(xp),
    xp,
    attributes,
    chapterId: typeof saved.chapterId === 'string' ? saved.chapterId : defaults.chapterId,
    quests,
    unlockedSkillIds: Array.isArray(saved.unlockedSkillIds)
      ? saved.unlockedSkillIds.filter((id): id is string => typeof id === 'string')
      : [],
  }
}

export function encodeSave(profile: ProgressProfile): string {
  const durableProfile: ProgressProfile = {
    level: profile.level,
    xp: profile.xp,
    attributes: { ...profile.attributes },
    chapterId: profile.chapterId,
    quests: Object.fromEntries(Object.entries(profile.quests).map(([id, quest]) => [id, {
      status: quest.status,
      objectiveIndex: quest.objectiveIndex,
      rewardGranted: quest.rewardGranted,
    }])),
    unlockedSkillIds: [...profile.unlockedSkillIds],
  }
  return JSON.stringify({ version: SAVE_VERSION, progress: durableProfile })
}

export function decodeSave(
  raw: string | null,
  definitions: QuestDefinition[] = academyTrainingQuests,
): SaveLoadResult {
  if (raw === null) return { profile: createInitialProfile(definitions), status: 'fresh' }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (isRecord(parsed) && typeof parsed.version === 'number' && Number.isFinite(parsed.version) && parsed.version > SAVE_VERSION) {
      return { profile: createInitialProfile(definitions), status: 'unsupported', message: 'This save was created by a newer version; progress is not loaded or overwritten.' }
    }
    if (!isRecord(parsed) || parsed.version !== SAVE_VERSION) {
      return { profile: createInitialProfile(definitions), status: 'recovered', message: 'Older save reset to a clean prototype profile.' }
    }
    const profile = normalizeProfile(parsed.progress, definitions)
    if (!profile) throw new Error('Save data did not match the current format.')
    return { profile, status: 'loaded' }
  } catch {
    return { profile: createInitialProfile(definitions), status: 'recovered', message: 'Unreadable save reset to a clean prototype profile.' }
  }
}

export function loadSave(
  storage: StorageLike | undefined,
  definitions: QuestDefinition[] = academyTrainingQuests,
): SaveLoadResult {
  if (!storage) {
    return { profile: createInitialProfile(definitions), status: 'unavailable', message: 'Browser storage is unavailable; progress will not persist.' }
  }
  try {
    return decodeSave(storage.getItem(SAVE_KEY), definitions)
  } catch {
    return { profile: createInitialProfile(definitions), status: 'recovered', message: 'Browser storage is unavailable; progress will not persist.' }
  }
}

export function writeSave(
  storage: StorageLike | undefined,
  profile: ProgressProfile,
  overwriteNewerVersion = false,
): boolean {
  if (!storage) return false
  try {
    if (!overwriteNewerVersion) {
      const existing = storage.getItem(SAVE_KEY)
      if (existing !== null) {
        try {
          const parsed: unknown = JSON.parse(existing)
          if (isRecord(parsed) && typeof parsed.version === 'number' && Number.isFinite(parsed.version) && parsed.version > SAVE_VERSION) {
            return false
          }
        } catch {
          // Replace corrupt data with a valid save.
        }
      }
    }
    storage.setItem(SAVE_KEY, encodeSave(profile))
    return true
  } catch {
    return false
  }
}

export function clearSave(storage: StorageLike | undefined): boolean {
  try {
    storage?.removeItem(SAVE_KEY)
    return Boolean(storage)
  } catch {
    return false
  }
}
