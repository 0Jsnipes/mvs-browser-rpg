import { describe, expect, it } from 'vitest'
import { academyTrainingQuests } from '../../../src/content/quests/academyTraining'
import { acceptQuest, applyQuestEvent, createQuestStates } from '../../../src/game/quests/QuestEngine'

describe('QuestEngine', () => {
  it('requires an accepted quest, rewards one defeat once, and unlocks its chain', () => {
    let quests = createQuestStates(academyTrainingQuests)
    quests = acceptQuest(academyTrainingQuests, quests, 'academy-combat-training')
    expect(quests['academy-combat-training'].status).toBe('active')

    const result = applyQuestEvent(academyTrainingQuests, quests, {
      kind: 'defeatEnemy', targetId: 'academy-sparring-construct',
    })
    expect(result.xpAwarded).toBe(100)
    expect(result.completedQuestIds).toEqual(['academy-combat-training'])
    expect(result.newlyAvailableQuestIds).toEqual(['academy-training-review'])
    expect(result.states['academy-training-review'].status).toBe('available')

    const repeatedDefeat = applyQuestEvent(academyTrainingQuests, result.states, {
      kind: 'defeatEnemy', targetId: 'academy-sparring-construct',
    })
    expect(repeatedDefeat.xpAwarded).toBe(0)
    expect(repeatedDefeat.states['academy-combat-training'].rewardGranted).toBe(true)
  })

  it('supports talking, defeating, object, and zone objectives in order', () => {
    const workflow = [{
      id: 'workflow', title: 'Workflow', summary: '', chapterId: 'prototype', rewardXp: 10,
      objectives: [
        { id: 'talk', kind: 'talkToNpc' as const, targetId: 'npc', description: 'Talk' },
        { id: 'fight', kind: 'defeatEnemy' as const, targetId: 'enemy', description: 'Fight' },
        { id: 'use', kind: 'interactObject' as const, targetId: 'object', description: 'Use' },
        { id: 'zone', kind: 'enterZone' as const, targetId: 'zone', description: 'Enter' },
      ],
    }]
    let quests = acceptQuest(workflow, createQuestStates(workflow), 'workflow')
    for (const [kind, targetId] of [
      ['talkToNpc', 'npc'], ['defeatEnemy', 'enemy'], ['interactObject', 'object'], ['enterZone', 'zone'],
    ] as const) {
      quests = applyQuestEvent(workflow, quests, { kind, targetId }).states
    }
    expect(quests.workflow.status).toBe('completed')
    expect(quests.workflow.objectiveIndex).toBe(4)
  })
})
