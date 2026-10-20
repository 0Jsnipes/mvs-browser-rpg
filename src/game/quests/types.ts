export type QuestObjectiveKind = 'talkToNpc' | 'defeatEnemy' | 'interactObject' | 'enterZone'

export interface QuestObjectiveDefinition {
  id: string
  kind: QuestObjectiveKind
  targetId: string
  description: string
}

export interface QuestDefinition {
  id: string
  title: string
  summary: string
  chapterId: string
  prototypeOnly?: boolean
  prerequisites?: string[]
  objectives: QuestObjectiveDefinition[]
  rewardXp: number
  nextQuestIds?: string[]
}

export interface QuestProgress {
  status: 'locked' | 'available' | 'active' | 'completed'
  objectiveIndex: number
  rewardGranted: boolean
}

export type QuestStateMap = Record<string, QuestProgress>

export interface QuestEvent {
  kind: QuestObjectiveKind
  targetId: string
}

export interface QuestEventResult {
  states: QuestStateMap
  xpAwarded: number
  completedQuestIds: string[]
  newlyAvailableQuestIds: string[]
  advancedObjective: { questId: string; objectiveIndex: number } | null
}
