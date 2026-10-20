export type StoryEventKind = 'interact' | 'enterZone' | 'dialogueChoice' | 'cutsceneCompleted' | 'combatCompleted' | 'timerElapsed'

export interface StoryEvent {
  kind: StoryEventKind
  targetId: string
  occurredAt?: number
}

export interface StoryTimedObjectiveDefinition {
  id: string
  description: string
  durationMs: number
  xpReward: number
  checkpointId?: string
  flags?: string[]
}

export interface StoryTimedObjectiveProgress {
  startedAt: number
  completed: boolean
}

export interface StoryCutsceneDefinition {
  id: string
  title: string
  beats: string[]
}

export interface StoryObjectiveDefinition {
  id: string
  description: string
  event: StoryEvent
  checkpointId?: string
  flags?: string[]
  xpReward?: number
  startsTimedObjective?: StoryTimedObjectiveDefinition
}

export interface StoryMissionDefinition {
  id: string
  title: string
  summary: string
  locationId: string
  activity?: 'exploration' | 'combat'
  combatEncounter?: StoryCombatEncounterDefinition
  objectives: StoryObjectiveDefinition[]
  nextMissionId?: string
}

export interface StoryCombatEncounterDefinition {
  id: string
  displayName: string
  modelId: 'dummy' | 'cadet' | 'vampire' | 'dalki'
  maxHealth: number
  pursuitSpeed: number
  meleeRange: number
  attackDamage: number
  attackWindupMs: number
  attackActiveMs: number
  attackRecoveryMs: number
}

export interface StoryChapterDefinition {
  id: string
  title: string
  sourceNotes?: string[]
  missions: StoryMissionDefinition[]
  nextChapterId?: string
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
  completedMissionIds: string[]
  completedChapterIds: string[]
  timedObjectives: Record<string, StoryTimedObjectiveProgress>
}

export interface StoryEventResult {
  progress: StoryProgress
  xpAwarded: number
  advancedObjective: boolean
  missionCompleted: boolean
  chapterComplete: boolean
}
