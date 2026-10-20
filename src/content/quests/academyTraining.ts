import type { QuestDefinition } from '../../game/quests/types'

export const academyTrainingQuests: QuestDefinition[] = [
  {
    id: 'academy-combat-training',
    title: 'Combat Training // Prototype',
    summary: 'Defeat the sparring construct in this non-canon prototype exercise.',
    chapterId: 'academy-prototype',
    prototypeOnly: true,
    objectives: [{
      id: 'defeat-construct',
      kind: 'defeatEnemy',
      targetId: 'academy-sparring-construct',
      description: 'Defeat the Sparring Construct',
    }],
    rewardXp: 100,
    nextQuestIds: ['academy-training-review'],
  },
  {
    id: 'academy-training-review',
    title: 'Training Review // Prototype',
    summary: 'Return to the instructor for a prototype debrief.',
    chapterId: 'academy-prototype',
    prototypeOnly: true,
    prerequisites: ['academy-combat-training'],
    objectives: [{
      id: 'report-training',
      kind: 'talkToNpc',
      targetId: 'academy-instructor',
      description: 'Speak with Instructor Vale',
    }],
    rewardXp: 25,
  },
]
