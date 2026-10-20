import type { QuestDefinition, QuestEvent, QuestEventResult, QuestStateMap } from './types'

export function createQuestStates(definitions: QuestDefinition[]): QuestStateMap {
  return Object.fromEntries(definitions.map((definition) => [definition.id, {
    status: definition.prerequisites?.length ? 'locked' : 'available',
    objectiveIndex: 0,
    rewardGranted: false,
  }]))
}

export function acceptQuest(
  definitions: QuestDefinition[],
  states: QuestStateMap,
  questId: string,
): QuestStateMap {
  const definition = definitions.find((quest) => quest.id === questId)
  const progress = states[questId]
  if (!definition || progress?.status !== 'available') return states
  if (definition.prerequisites?.some((id) => states[id]?.status !== 'completed')) return states
  return { ...states, [questId]: { ...progress, status: 'active' } }
}

export function applyQuestEvent(
  definitions: QuestDefinition[],
  states: QuestStateMap,
  event: QuestEvent,
): QuestEventResult {
  const next = { ...states }
  const completedQuestIds: string[] = []
  let xpAwarded = 0
  let advancedObjective: QuestEventResult['advancedObjective'] = null
  let changed = false

  for (const quest of definitions) {
    const progress = next[quest.id]
    if (progress?.status !== 'active' || progress.rewardGranted) continue
    const objective = quest.objectives[progress.objectiveIndex]
    if (!objective || objective.kind !== event.kind || objective.targetId !== event.targetId) continue

    const objectiveIndex = progress.objectiveIndex + 1
    changed = true
    advancedObjective = { questId: quest.id, objectiveIndex }
    if (objectiveIndex < quest.objectives.length) {
      next[quest.id] = { ...progress, objectiveIndex }
      continue
    }

    next[quest.id] = { status: 'completed', objectiveIndex, rewardGranted: true }
    completedQuestIds.push(quest.id)
    xpAwarded += quest.rewardXp
  }

  if (!changed) {
    return { states, xpAwarded: 0, completedQuestIds, newlyAvailableQuestIds: [], advancedObjective: null }
  }

  const newlyAvailableQuestIds: string[] = []
  for (const completedId of completedQuestIds) {
    const completedQuest = definitions.find((quest) => quest.id === completedId)
    for (const nextId of completedQuest?.nextQuestIds ?? []) {
      const nextQuest = definitions.find((quest) => quest.id === nextId)
      if (!nextQuest || next[nextId]?.status !== 'locked') continue
      if (nextQuest.prerequisites?.every((id) => next[id]?.status === 'completed')) {
        next[nextId] = { ...next[nextId], status: 'available' }
        newlyAvailableQuestIds.push(nextId)
      }
    }
  }

  return { states: next, xpAwarded, completedQuestIds, newlyAvailableQuestIds, advancedObjective }
}
