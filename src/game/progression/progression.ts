import type { QuestDefinition } from '../quests/types'
import { createQuestStates } from '../quests/QuestEngine'
import { canUnlockAbility, storyAbilityUnlocks, type AbilityUnlockDefinition } from '../../content/abilities/unlocks'
import { openingChapter } from '../../content/story/openingChapter'
import { createStoryProgress } from '../story/StoryEngine'
import type { PlayerAttributes, ProgressProfile } from './types'

export const XP_PER_LEVEL = 100

export const defaultAttributes: PlayerAttributes = {
  might: 5,
  vitality: 5,
  agility: 5,
  will: 5,
}

export function levelForExperience(xp: number): number {
  return Math.floor(Math.max(0, xp) / XP_PER_LEVEL) + 1
}

export function experienceIntoLevel(xp: number): number {
  return Math.max(0, xp) % XP_PER_LEVEL
}

export function createInitialProfile(definitions: QuestDefinition[]): ProgressProfile {
  return {
    level: 1,
    xp: 0,
    attributes: { ...defaultAttributes },
    story: createStoryProgress(openingChapter),
    developerArena: {
      chapterId: 'academy-prototype',
      quests: createQuestStates(definitions),
    },
    unlockedSkillIds: [],
  }
}

export function grantExperience(profile: ProgressProfile, amount: number): ProgressProfile {
  const xp = profile.xp + Math.max(0, Math.floor(amount))
  return { ...profile, xp, level: levelForExperience(xp) }
}

export function unlockAvailableAbilities(
  profile: ProgressProfile,
  definitions: AbilityUnlockDefinition[] = storyAbilityUnlocks,
): ProgressProfile {
  const completedQuestIds = Object.entries(profile.developerArena.quests)
    .filter(([, progress]) => progress.status === 'completed')
    .map(([id]) => id)
  const completedMissionIds = [...new Set([
    ...profile.story.completedMissionIds,
    ...Object.entries(profile.story.missions)
      .filter(([, progress]) => progress.status === 'completed')
      .map(([id]) => id),
  ])]
  const unlocked = definitions
    .filter((ability) => canUnlockAbility(ability, profile.level, profile.story.chapterId, completedQuestIds, completedMissionIds, profile.story.flags))
    .map((ability) => ability.id)
  const unlockedSkillIds = [...new Set([...profile.unlockedSkillIds, ...unlocked])]
  return unlockedSkillIds.length === profile.unlockedSkillIds.length
    ? profile
    : { ...profile, unlockedSkillIds }
}
