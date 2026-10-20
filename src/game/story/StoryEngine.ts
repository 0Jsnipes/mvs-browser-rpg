import type { StoryChapterDefinition, StoryEvent, StoryEventResult, StoryMissionDefinition, StoryMissionProgress, StoryProgress } from './types'

export function getActiveStoryMission(chapter: StoryChapterDefinition, progress: StoryProgress): StoryMissionDefinition | null {
  return chapter.missions.find((mission) => mission.id === progress.missionId) ?? null
}

export function getActiveStoryObjective(chapter: StoryChapterDefinition, progress: StoryProgress) {
  const mission = getActiveStoryMission(chapter, progress)
  if (!mission) return null
  const missionProgress = progress.missions[mission.id]
  return missionProgress?.status === 'active' ? mission.objectives[missionProgress.objectiveIndex] ?? null : null
}

export function createStoryProgress(chapter: StoryChapterDefinition): StoryProgress {
  const firstMissionId = chapter.missions[0]?.id ?? null
  const missions: Record<string, StoryMissionProgress> = Object.fromEntries(chapter.missions.map((mission, index) => [mission.id, {
    status: index === 0 ? 'active' : 'locked',
    objectiveIndex: 0,
  }]))
  return {
    chapterId: chapter.id,
    missionId: firstMissionId,
    checkpointId: null,
    missions,
    flags: [],
  }
}

export function applyStoryEvent(
  chapter: StoryChapterDefinition,
  progress: StoryProgress,
  event: StoryEvent,
): StoryEventResult {
  const mission = chapter.missions.find((item) => item.id === progress.missionId)
  const missionProgress = mission ? progress.missions[mission.id] : undefined
  const objective = mission && missionProgress?.status === 'active'
    ? mission.objectives[missionProgress.objectiveIndex]
    : undefined
  if (!mission || !missionProgress || !objective || objective.event.kind !== event.kind || objective.event.targetId !== event.targetId) {
    return { progress, xpAwarded: 0, advancedObjective: false, missionCompleted: false, chapterComplete: progress.missionId === null }
  }

  const nextObjectiveIndex = missionProgress.objectiveIndex + 1
  const missionCompleted = nextObjectiveIndex >= mission.objectives.length
  const nextMissions = {
    ...progress.missions,
    [mission.id]: {
      status: missionCompleted ? 'completed' as const : 'active' as const,
      objectiveIndex: nextObjectiveIndex,
    },
  }
  let nextMissionId: string | null = progress.missionId
  if (missionCompleted) {
    const nextMission = mission.nextMissionId
      ? chapter.missions.find((item) => item.id === mission.nextMissionId)
      : undefined
    if (nextMission) {
      nextMissionId = nextMission.id
      nextMissions[nextMission.id] = { ...nextMissions[nextMission.id], status: 'active' }
    } else {
      nextMissionId = null
    }
  }

  const flags = [...new Set([...progress.flags, ...(objective.flags ?? [])])]
  const nextProgress: StoryProgress = {
    ...progress,
    missionId: nextMissionId,
    checkpointId: objective.checkpointId ?? progress.checkpointId,
    missions: nextMissions,
    flags,
  }
  return {
    progress: nextProgress,
    xpAwarded: Math.max(0, Math.floor(objective.xpReward ?? 0)),
    advancedObjective: true,
    missionCompleted,
    chapterComplete: nextMissionId === null,
  }
}
