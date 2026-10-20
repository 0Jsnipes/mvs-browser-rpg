export type StoryEventKind = 'interact' | 'enterZone' | 'dialogueChoice' | 'cutsceneCompleted' | 'combatCompleted'

export interface StoryEvent {
  kind: StoryEventKind
  targetId: string
}

export interface StoryObjectiveDefinition {
  id: string
  description: string
  event: StoryEvent
  checkpointId?: string
  flags?: string[]
  xpReward?: number
}

export interface StoryMissionDefinition {
  id: string
  title: string
  summary: string
  locationId: string
  activity?: 'exploration' | 'combat'
  objectives: StoryObjectiveDefinition[]
  nextMissionId?: string
}

export interface StoryChapterDefinition {
  id: string
  title: string
  sourceNotes: string[]
  missions: StoryMissionDefinition[]
}

export interface StoryMissionProgress {
  status: 'locked' | 'active' | 'completed'
  objectiveIndex: number
}

export interface StoryProgress {
  chapterId: string
  missionId: string | null
  checkpointId: string | null
  missions: Record<string, StoryMissionProgress>
  flags: string[]
}

export interface StoryEventResult {
  progress: StoryProgress
  xpAwarded: number
  advancedObjective: boolean
  missionCompleted: boolean
  chapterComplete: boolean
}
