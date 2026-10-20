import { academyTrainingQuests } from '../../content/quests/academyTraining'
import { storyChapters } from '../../content/story/chapters'
import { openingChapter } from '../../content/story/openingChapter'
import { createInitialProfile, levelForExperience } from '../progression/progression'
import type { ProgressProfile } from '../progression/types'
import type { QuestDefinition, QuestProgress } from '../quests/types'
import { createStoryProgress, getStoryTimedObjectives } from '../story/StoryEngine'
import type { StoryChapterDefinition, StoryProgress } from '../story/types'

export const SAVE_KEY = 'mvs-browser-rpg:progress'
export const SAVE_VERSION = 2
const PREVIOUS_SAVE_VERSION = 1

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export type SaveLoadStatus = 'fresh' | 'loaded' | 'migrated' | 'recovered' | 'unavailable' | 'unsupported'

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

function normalizeQuestStates(
  saved: unknown,
  definitions: QuestDefinition[],
  fallback: ProgressProfile['developerArena']['quests'],
): ProgressProfile['developerArena']['quests'] | null {
  if (!isRecord(saved)) return null
  const quests = { ...fallback }
  for (const definition of definitions) {
    quests[definition.id] = normalizeQuestProgress(saved[definition.id], fallback[definition.id], definition.objectives.length)
  }
  return quests
}

function normalizeStoryProgress(
  saved: unknown,
  chapters: StoryChapterDefinition[],
): StoryProgress | null {
  if (!isRecord(saved) || typeof saved.chapterId !== 'string' || !isRecord(saved.missions)) return null
  const chapter = chapters.find((definition) => definition.id === saved.chapterId)
  if (!chapter) return null
  const chapterFallback = createStoryProgress(chapter)
  const missions: StoryProgress['missions'] = { ...chapterFallback.missions }
  for (const definition of chapter.missions) {
    const savedMission = saved.missions[definition.id]
    if (!isRecord(savedMission)) continue
    const statuses: StoryProgress['missions'][string]['status'][] = ['locked', 'active', 'completed']
    const status = statuses.includes(savedMission.status as StoryProgress['missions'][string]['status'])
      ? savedMission.status as StoryProgress['missions'][string]['status']
      : missions[definition.id].status
    const objectiveIndex = typeof savedMission.objectiveIndex === 'number' && Number.isFinite(savedMission.objectiveIndex)
      ? Math.max(0, Math.min(definition.objectives.length, Math.floor(savedMission.objectiveIndex)))
      : 0
    missions[definition.id] = { status, objectiveIndex }
  }
  const missionId = saved.missionId === null
    ? null
    : typeof saved.missionId === 'string' && missions[saved.missionId]?.status === 'active'
      ? saved.missionId
      : chapterFallback.missionId
  const activeMissionIds = Object.entries(missions).filter(([, mission]) => mission.status === 'active').map(([id]) => id)
  if ((missionId === null && activeMissionIds.length > 0)
    || (missionId !== null && (activeMissionIds.length !== 1 || activeMissionIds[0] !== missionId))) return null

  const allMissionIds = new Set(chapters.flatMap((item) => item.missions.map((mission) => mission.id)))
  const allChapterIds = new Set(chapters.map((item) => item.id))
  const timedObjectiveIds = new Set(chapters.flatMap(getStoryTimedObjectives).map((objective) => objective.id))
  const completedMissionIds = new Set(Array.isArray(saved.completedMissionIds)
    ? saved.completedMissionIds.filter((id): id is string => typeof id === 'string' && allMissionIds.has(id))
    : [])
  for (const [id, progress] of Object.entries(missions)) {
    if (progress.status === 'completed') completedMissionIds.add(id)
  }
  const completedChapterIds = new Set(Array.isArray(saved.completedChapterIds)
    ? saved.completedChapterIds.filter((id): id is string => typeof id === 'string' && allChapterIds.has(id))
    : [])
  if (missionId === null && chapter.missions.length > 0
    && chapter.missions.every((definition) => missions[definition.id].status === 'completed')) {
    completedChapterIds.add(chapter.id)
  }
  const timedObjectives: StoryProgress['timedObjectives'] = {}
  if (isRecord(saved.timedObjectives)) {
    for (const [id, value] of Object.entries(saved.timedObjectives)) {
      if (!timedObjectiveIds.has(id) || !isRecord(value)) continue
      if (typeof value.startedAt !== 'number' || !Number.isFinite(value.startedAt) || value.startedAt < 0) continue
      timedObjectives[id] = { startedAt: value.startedAt, completed: value.completed === true }
    }
  }

  return {
    chapterId: chapter.id,
    missionId,
    checkpointId: typeof saved.checkpointId === 'string' ? saved.checkpointId : null,
    missions,
    flags: Array.isArray(saved.flags) ? saved.flags.filter((flag): flag is string => typeof flag === 'string') : [],
    completedMissionIds: [...completedMissionIds],
    completedChapterIds: [...completedChapterIds],
    timedObjectives,
  }
}

function normalizeProfile(
  saved: unknown,
  definitions: QuestDefinition[],
  version: number,
  chapters: StoryChapterDefinition[],
): ProgressProfile | null {
  if (!isRecord(saved) || !isRecord(saved.attributes)) return null
  if (typeof saved.xp !== 'number' || !Number.isFinite(saved.xp) || saved.xp < 0) return null
  const xp = Math.floor(saved.xp)
  const attributes = {} as ProgressProfile['attributes']
  for (const key of ['might', 'vitality', 'agility', 'will'] as const) {
    const value = saved.attributes[key]
    if (typeof value !== 'number' || !Number.isFinite(value)) return null
    attributes[key] = Math.max(1, Math.min(100, Math.floor(value)))
  }

  const defaults = createInitialProfile(definitions)
  const opening = chapters.find((chapter) => chapter.id === openingChapter.id)
  if (!opening) return null
  const savedArena = version === PREVIOUS_SAVE_VERSION ? saved : saved.developerArena
  if (!isRecord(savedArena)) return null
  const quests = normalizeQuestStates(savedArena.quests, definitions, defaults.developerArena.quests)
  if (!quests) return null
  const story = version === PREVIOUS_SAVE_VERSION
    ? createStoryProgress(opening)
    : normalizeStoryProgress(saved.story, chapters)
  if (!story) return null

  return {
    level: levelForExperience(xp),
    xp,
    attributes,
    story,
    developerArena: {
      chapterId: typeof savedArena.chapterId === 'string' ? savedArena.chapterId : defaults.developerArena.chapterId,
      quests,
    },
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
    story: {
      ...profile.story,
      missions: Object.fromEntries(Object.entries(profile.story.missions).map(([id, mission]) => [id, { ...mission }])),
      flags: [...profile.story.flags],
    },
    developerArena: {
      chapterId: profile.developerArena.chapterId,
      quests: Object.fromEntries(Object.entries(profile.developerArena.quests).map(([id, quest]) => [id, {
        status: quest.status,
        objectiveIndex: quest.objectiveIndex,
        rewardGranted: quest.rewardGranted,
      }])) ,
    },
    unlockedSkillIds: [...profile.unlockedSkillIds],
  }
  return JSON.stringify({ version: SAVE_VERSION, progress: durableProfile })
}

export function decodeSave(
  raw: string | null,
  definitions: QuestDefinition[] = academyTrainingQuests,
  chapters: StoryChapterDefinition[] = storyChapters,
): SaveLoadResult {
  if (raw === null) return { profile: createInitialProfile(definitions), status: 'fresh' }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (isRecord(parsed) && typeof parsed.version === 'number' && Number.isFinite(parsed.version) && parsed.version > SAVE_VERSION) {
      return { profile: createInitialProfile(definitions), status: 'unsupported', message: 'This save was created by a newer version; progress is not loaded or overwritten.' }
    }
    if (!isRecord(parsed) || (parsed.version !== SAVE_VERSION && parsed.version !== PREVIOUS_SAVE_VERSION)) {
      return { profile: createInitialProfile(definitions), status: 'recovered', message: 'Older save reset to a clean story profile.' }
    }
    const profile = normalizeProfile(parsed.progress, definitions, parsed.version, chapters)
    if (!profile) throw new Error('Save data did not match the current format.')
    return parsed.version === PREVIOUS_SAVE_VERSION
      ? { profile, status: 'migrated', message: 'Progress was upgraded to the story save format; training arena quests are preserved.' }
      : { profile, status: 'loaded' }
  } catch {
    return { profile: createInitialProfile(definitions), status: 'recovered', message: 'Unreadable save reset to a clean story profile.' }
  }
}

export function loadSave(
  storage: StorageLike | undefined,
  definitions: QuestDefinition[] = academyTrainingQuests,
  chapters: StoryChapterDefinition[] = storyChapters,
): SaveLoadResult {
  if (!storage) {
    return { profile: createInitialProfile(definitions), status: 'unavailable', message: 'Browser storage is unavailable; progress will not persist.' }
  }
  try {
    const result = decodeSave(storage.getItem(SAVE_KEY), definitions, chapters)
    if (result.status !== 'migrated') return result
    const persisted = writeSave(storage, result.profile)
    return {
      ...result,
      message: persisted
        ? result.message
        : 'Progress was upgraded in memory, but the v2 save could not be written to browser storage.',
    }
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
