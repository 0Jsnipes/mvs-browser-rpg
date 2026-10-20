export interface AbilityUnlockDefinition {
  id: string
  name: string
  discipline: 'blood' | 'shadow'
  description: string
  requiredLevel: number
  requiredQuestIds: string[]
  requiredChapterId: string
  requiredMissionIds?: string[]
}

// These are future placeholders only. The approved chapter outline must supply their requirements.
export const futureAbilityUnlocks: AbilityUnlockDefinition[] = [
  {
    id: 'blood-swipe',
    name: 'Blood Swipe',
    discipline: 'blood',
    description: 'A future blood discipline ability.',
    requiredLevel: 5,
    requiredQuestIds: ['canonical-blood-discipline-unlock'],
    requiredChapterId: 'canonical-chapter-outline-pending',
  },
  {
    id: 'shadow-step',
    name: 'Shadow Step',
    discipline: 'shadow',
    description: 'A future shadow discipline ability.',
    requiredLevel: 8,
    requiredQuestIds: ['canonical-shadow-discipline-unlock'],
    requiredChapterId: 'canonical-chapter-outline-pending',
  },
]

export function canUnlockAbility(
  ability: AbilityUnlockDefinition,
  level: number,
  chapterId: string,
  completedQuestIds: string[],
  completedMissionIds: string[] = [],
): boolean {
  return level >= ability.requiredLevel
    && chapterId === ability.requiredChapterId
    && ability.requiredQuestIds.every((questId) => completedQuestIds.includes(questId))
    && (ability.requiredMissionIds ?? []).every((missionId) => completedMissionIds.includes(missionId))
}
