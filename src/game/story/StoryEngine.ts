import type { StoryChapterDefinition, StoryEvent, StoryEventResult, StoryMissionDefinition, StoryMissionProgress, StoryProgress, StoryTimedObjectiveDefinition } from './types'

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
    completedMissionIds: [],
    completedChapterIds: [],
    timedObjectives: {},
  }
}

export function getStoryTimedObjectives(chapter: StoryChapterDefinition): StoryTimedObjectiveDefinition[] {
  return chapter.missions.flatMap((mission) => mission.objectives.flatMap((objective) =>
    objective.startsTimedObjective ? [objective.startsTimedObjective] : []))
}

function mergeIds(previous: string[], next: string[]): string[] {
  return [...new Set([...previous, ...next])]
}

export function applyStoryEvent(
  chapter: StoryChapterDefinition,
  progress: StoryProgress,
  event: StoryEvent,
  nextChapter?: StoryChapterDefinition,
  chapters: StoryChapterDefinition[] = [chapter],
): StoryEventResult {
  if (event.kind === 'timerElapsed') {
    const definition = chapters.flatMap(getStoryTimedObjectives).find((item) => item.id === event.targetId)
    const timer = progress.timedObjectives[event.targetId]
    const occurredAt = event.occurredAt ?? Date.now()
    if (!definition || !timer || timer.completed || occurredAt < timer.startedAt + definition.durationMs) {
      return { progress, xpAwarded: 0, advancedObjective: false, missionCompleted: false, chapterComplete: progress.missionId === null }
    }
    const nextProgress: StoryProgress = {
      ...progress,
      checkpointId: definition.checkpointId ?? progress.checkpointId,
      flags: mergeIds(progress.flags, definition.flags ?? []),
      timedObjectives: {
        ...progress.timedObjectives,
        [definition.id]: { ...timer, completed: true },
      },
    }
    return {
      progress: nextProgress,
      xpAwarded: Math.max(0, Math.floor(definition.xpReward)),
      advancedObjective: true,
      missionCompleted: false,
      chapterComplete: progress.missionId === null,
    }
  }

  if (progress.chapterId !== chapter.id) {
    return { progress, xpAwarded: 0, advancedObjective: false, missionCompleted: false, chapterComplete: progress.missionId === null }
  }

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

  const flags = mergeIds(progress.flags, objective.flags ?? [])
  const timedObjectives = objective.startsTimedObjective && !progress.timedObjectives[objective.startsTimedObjective.id]
    ? {
      ...progress.timedObjectives,
      [objective.startsTimedObjective.id]: { startedAt: event.occurredAt ?? Date.now(), completed: false },
    }
    : progress.timedObjectives
  let nextProgress: StoryProgress = {
    ...progress,
    missionId: nextMissionId,
    checkpointId: objective.checkpointId ?? progress.checkpointId,
    missions: nextMissions,
    flags,
    completedMissionIds: missionCompleted ? mergeIds(progress.completedMissionIds, [mission.id]) : progress.completedMissionIds,
    timedObjectives,
  }
  let chapterComplete = false
  if (missionCompleted && nextMissionId === null) {
    chapterComplete = true
    nextProgress = {
      ...nextProgress,
      completedChapterIds: mergeIds(progress.completedChapterIds, [chapter.id]),
    }
    if (chapter.nextChapterId && nextChapter?.id === chapter.nextChapterId) {
      const nextProgressState = createStoryProgress(nextChapter)
      nextProgress = {
        ...nextProgress,
        chapterId: nextChapter.id,
        missionId: nextProgressState.missionId,
        checkpointId: null,
        missions: nextProgressState.missions,
      }
    }
  }
  return {
    progress: nextProgress,
    xpAwarded: Math.max(0, Math.floor(objective.xpReward ?? 0)),
    advancedObjective: true,
    missionCompleted,
    chapterComplete,
  }
}
