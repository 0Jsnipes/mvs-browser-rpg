import type { QuestStateMap } from '../quests/types'
import type { StoryProgress } from '../story/types'

export type AttributeId = 'might' | 'vitality' | 'agility' | 'will'
export type PlayerAttributes = Record<AttributeId, number>

export interface ProgressProfile {
  level: number
  xp: number
  attributes: PlayerAttributes
  story: StoryProgress
  developerArena: {
    chapterId: string
    quests: QuestStateMap
  }
  unlockedSkillIds: string[]
}
