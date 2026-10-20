export interface AbilityUnlockDefinition {
  id: string
  name: string
  discipline: 'blood' | 'shadow'
  description: string
  requiredLevel: number
  requiredQuestIds: string[]
  requiredChapterId?: string
  requiredMissionIds?: string[]
  requiredStoryFlags?: string[]
}

// These are prototype gates tied to campaign milestones, not claims about canon ability timing.
export const storyAbilityUnlocks: AbilityUnlockDefinition[] = [
  {
    id: 'blood-swipe',
    name: 'Blood Swipe',
    discipline: 'blood',
    description: 'Prototype blood skill; requires a held Dalki invasion front and Level 2.',
    requiredLevel: 2,
    requiredQuestIds: [],
    requiredStoryFlags: ['first-invasion-held'],
  },
  {
    id: 'shadow-step',
    name: 'Shadow Step',
    discipline: 'shadow',
    description: 'Prototype shadow skill; requires the first war engagement and Level 3.',
    requiredLevel: 3,
    requiredQuestIds: [],
    requiredStoryFlags: ['first-war-engagement-held'],
  },
]

export function canUnlockAbility(
  ability: AbilityUnlockDefinition,
  level: number,
  chapterId: string,
  completedQuestIds: string[],
  completedMissionIds: string[] = [],
  storyFlags: string[] = [],
): boolean {
  return level >= ability.requiredLevel
    && (!ability.requiredChapterId || chapterId === ability.requiredChapterId)
    && ability.requiredQuestIds.every((questId) => completedQuestIds.includes(questId))
    && (ability.requiredMissionIds ?? []).every((missionId) => completedMissionIds.includes(missionId))
    && (ability.requiredStoryFlags ?? []).every((flag) => storyFlags.includes(flag))
}
