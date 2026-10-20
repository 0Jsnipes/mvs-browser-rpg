import { describe, expect, it } from 'vitest'
import { futureAbilityUnlocks, canUnlockAbility } from '../../content/abilities/unlocks'
import { academyTrainingQuests } from '../../content/quests/academyTraining'
import { createInitialProfile, grantExperience, levelForExperience } from './progression'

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
})
