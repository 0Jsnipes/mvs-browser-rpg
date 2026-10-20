import type { QuestStateMap } from '../quests/types'

export type AttributeId = 'might' | 'vitality' | 'agility' | 'will'
export type PlayerAttributes = Record<AttributeId, number>

export interface ProgressProfile {
  level: number
  xp: number
  attributes: PlayerAttributes
  chapterId: string
  quests: QuestStateMap
  unlockedSkillIds: string[]
}
