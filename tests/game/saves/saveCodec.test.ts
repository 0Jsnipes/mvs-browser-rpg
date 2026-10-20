import { describe, expect, it } from 'vitest'
import { academyTrainingQuests } from '../../../src/content/quests/academyTraining'
import { storyChapters } from '../../../src/content/story/chapters'
import { createInitialProfile, grantExperience } from '../../../src/game/progression/progression'
import { applyQuestEvent } from '../../../src/game/quests/QuestEngine'
import { createStoryProgress } from '../../../src/game/story/StoryEngine'
import type { StoryChapterDefinition } from '../../../src/game/story/types'
import { clearSave, decodeSave, encodeSave, loadSave, SAVE_KEY, SAVE_VERSION, writeSave } from '../../../src/game/saves/saveCodec'

describe('versioned progress saves', () => {
  it('round-trips durable progress without runtime state', () => {
    const profile = grantExperience(createInitialProfile(academyTrainingQuests), 125)
    profile.attributes.might = 7
    profile.developerArena.chapterId = 'chapter-test-fixture'
    profile.story.missions['school-corridor'].objectiveIndex = 1
    profile.story.checkpointId = 'school-corridor-complete'
    profile.story.timedObjectives['sunlight-avoidance'] = { startedAt: 1_700_000_000_000, completed: false }
    profile.unlockedSkillIds = ['future-test-fixture']
    profile.developerArena.quests['academy-combat-training'].status = 'active'
    const loaded = decodeSave(encodeSave(profile), academyTrainingQuests)
    expect(loaded.status).toBe('loaded')
    expect(loaded.profile).toEqual(profile)
  })

  it('recovers cleanly from corrupt and older save formats', () => {
    expect(decodeSave('{broken', academyTrainingQuests).status).toBe('recovered')
    expect(decodeSave('{"version":0}', academyTrainingQuests)).toMatchObject({
      status: 'recovered', profile: { level: 1, xp: 0 },
    })
  })

  it('migrates v1 progress while preserving training quests and global progression', () => {
    const initial = createInitialProfile(academyTrainingQuests)
    const v1 = JSON.stringify({
      version: 1,
      progress: {
        level: 3,
        xp: 225,
        attributes: { might: 8, vitality: 6, agility: 5, will: 5 },
        chapterId: 'academy-prototype',
        quests: {
          'academy-combat-training': { status: 'completed', objectiveIndex: 1, rewardGranted: true },
          'academy-training-review': { status: 'available', objectiveIndex: 0, rewardGranted: false },
        },
        unlockedSkillIds: ['preserved-skill'],
      },
    })
    const migrated = decodeSave(v1, academyTrainingQuests)
    expect(migrated.status).toBe('migrated')
    expect(migrated.profile).toMatchObject({
      xp: 225,
      level: 3,
      attributes: { might: 8, vitality: 6 },
      unlockedSkillIds: ['preserved-skill'],
      developerArena: {
        chapterId: 'academy-prototype',
        quests: {
          'academy-combat-training': { status: 'completed', rewardGranted: true },
          'academy-training-review': { status: 'available' },
        },
      },
      story: { chapterId: 'opening-chapter', missionId: 'school-corridor' },
    })
    expect(migrated.profile.story.missions).toEqual(initial.story.missions)

    const values = new Map([[SAVE_KEY, v1]])
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value) },
      removeItem: (key: string) => { values.delete(key) },
    }
    expect(loadSave(storage, academyTrainingQuests).status).toBe('migrated')
    expect(JSON.parse(values.get(SAVE_KEY) ?? '{}').version).toBe(SAVE_VERSION)
  })

  it('loads a registered future chapter and carries earlier completion history', () => {
    const secondChapter: StoryChapterDefinition = {
      id: 'second-chapter', title: 'Second chapter', missions: [
        { id: 'second-mission', title: 'Second mission', summary: '', locationId: 'new-location', objectives: [{ id: 'begin', description: 'Begin', event: { kind: 'interact', targetId: 'start' } }] },
      ],
    }
    const chapters = [...storyChapters, secondChapter]
    const profile = createInitialProfile(academyTrainingQuests)
    profile.story = createStoryProgress(secondChapter)
    profile.story.completedMissionIds = ['academy-arrival']
    profile.story.completedChapterIds = ['opening-chapter']
    const restored = decodeSave(encodeSave(profile), academyTrainingQuests, chapters)
    expect(restored.status).toBe('loaded')
    expect(restored.profile.story).toEqual(profile.story)
  })

  it('preserves a newer-version save unless the player explicitly resets progress', () => {
    const newerSave = JSON.stringify({ version: SAVE_VERSION + 1, progress: { xp: 500 } })
    const values = new Map([[SAVE_KEY, newerSave]])
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value) },
      removeItem: (key: string) => { values.delete(key) },
    }

    expect(loadSave(storage, academyTrainingQuests)).toMatchObject({
      status: 'unsupported',
      message: expect.stringContaining('newer version'),
      profile: { level: 1, xp: 0 },
    })
    const freshProfile = createInitialProfile(academyTrainingQuests)
    expect(writeSave(storage, freshProfile)).toBe(false)
    expect(values.get(SAVE_KEY)).toBe(newerSave)
    expect(writeSave(storage, freshProfile, true)).toBe(true)
    expect(loadSave(storage, academyTrainingQuests).status).toBe('loaded')
  })

  it('persists the durable profile through the storage adapter without serializing runtime fields', () => {
    const values = new Map<string, string>()
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value) },
      removeItem: (key: string) => { values.delete(key) },
    }
    const profile = createInitialProfile(academyTrainingQuests)
    const runtimeState = Object.assign({}, profile, { attackReference: { volatile: true } })
    expect(writeSave(storage, runtimeState)).toBe(true)
    expect(values.has(SAVE_KEY)).toBe(true)
    expect(loadSave(storage, academyTrainingQuests)).toMatchObject({ status: 'loaded', profile })
    expect(values.get(SAVE_KEY)).not.toContain('attackReference')
    expect(clearSave(storage)).toBe(true)
    expect(loadSave(storage, academyTrainingQuests).status).toBe('fresh')
  })

  it('does not replay a quest reward from a completed save after reload', () => {
    const profile = grantExperience(createInitialProfile(academyTrainingQuests), 100)
    profile.developerArena.quests['academy-combat-training'] = { status: 'completed', objectiveIndex: 1, rewardGranted: true }
    const restored = decodeSave(encodeSave(profile), academyTrainingQuests).profile
    const repeated = applyQuestEvent(academyTrainingQuests, restored.developerArena.quests, {
      kind: 'defeatEnemy',
      targetId: 'academy-sparring-construct',
    })
    expect(restored.xp).toBe(100)
    expect(repeated.xpAwarded).toBe(0)
    expect(repeated.states['academy-combat-training']).toEqual(restored.developerArena.quests['academy-combat-training'])
  })
})
