import { describe, expect, it } from 'vitest'
import { futureAbilityUnlocks, canUnlockAbility } from '../../content/abilities/unlocks'
import { academyTrainingQuests } from '../../content/quests/academyTraining'
import { createInitialProfile, grantExperience, levelForExperience, unlockAvailableAbilities } from './progression'

describe('progression', () => {
  it('grants reusable XP and derives level thresholds', () => {
    const profile = grantExperience(createInitialProfile(academyTrainingQuests), 225)
    expect(profile).toMatchObject({ xp: 225, level: 3 })
    expect(levelForExperience(0)).toBe(1)
  })

  it('keeps future blood and shadow skills locked behind canonical requirements', () => {
    expect(canUnlockAbility(futureAbilityUnlocks[0], 99, 'academy-prototype', ['canonical-blood-discipline-unlock'])).toBe(false)
    expect(createInitialProfile(academyTrainingQuests).unlockedSkillIds).toEqual([])
  })

  it('requires the configured story mission before a story-gated ability can unlock', () => {
    const ability = {
      id: 'fixture-story-skill',
      name: 'Fixture skill',
      discipline: 'blood' as const,
      description: 'Test-only gate',
      requiredLevel: 2,
      requiredQuestIds: [],
      requiredChapterId: 'opening-chapter',
      requiredMissionIds: ['academy-arrival'],
    }
    expect(canUnlockAbility(ability, 2, 'opening-chapter', [], [])).toBe(false)
    expect(canUnlockAbility(ability, 2, 'opening-chapter', [], ['academy-arrival'])).toBe(true)

    const profile = grantExperience(createInitialProfile(academyTrainingQuests), 100)
    const beforeMission = unlockAvailableAbilities(profile, [ability])
    expect(beforeMission.unlockedSkillIds).toEqual([])
    const afterMission = {
      ...profile,
      story: {
        ...profile.story,
        missionId: null,
        missions: Object.fromEntries(Object.entries(profile.story.missions).map(([id, mission]) => [id, {
          ...mission,
          status: id === 'academy-arrival' ? 'completed' as const : 'locked' as const,
        }])),
      },
    }
    expect(unlockAvailableAbilities(afterMission, [ability]).unlockedSkillIds).toEqual(['fixture-story-skill'])
  })
})
