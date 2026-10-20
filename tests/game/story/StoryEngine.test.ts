import { describe, expect, it } from 'vitest'
import { applyStoryEvent, createStoryProgress } from '../../../src/game/story/StoryEngine'
import type { StoryChapterDefinition } from '../../../src/game/story/types'

const chapter: StoryChapterDefinition = {
  id: 'test-chapter',
  title: 'Test chapter',
  missions: [
    {
      id: 'first',
      title: 'First mission',
      locationId: 'hall',
      objectives: [
        { id: 'arrive', description: 'Enter the hall', event: { kind: 'enterZone', targetId: 'hall' } },
        { id: 'inspect', description: 'Inspect the object', event: { kind: 'interact', targetId: 'object' }, xpReward: 5, checkpointId: 'object-seen' },
      ],
      nextMissionId: 'second',
    },
    {
      id: 'second',
      title: 'Second mission',
      locationId: 'hall',
      objectives: [{ id: 'talk', description: 'Talk to the guide', event: { kind: 'interact', targetId: 'guide' } }],
    },
  ],
}

describe('story progression', () => {
  it('advances the active objective in order and awards its XP once', () => {
    const initial = createStoryProgress(chapter)
    const arrived = applyStoryEvent(chapter, initial, { kind: 'enterZone', targetId: 'hall' })
    expect(arrived.progress.missions.first.objectiveIndex).toBe(1)
    expect(arrived.progress.checkpointId).toBeNull()

    const inspected = applyStoryEvent(chapter, arrived.progress, { kind: 'interact', targetId: 'object' })
    expect(inspected).toMatchObject({ xpAwarded: 5, missionCompleted: true })
    expect(inspected.progress).toMatchObject({ missionId: 'second', checkpointId: 'object-seen' })

    const duplicate = applyStoryEvent(chapter, inspected.progress, { kind: 'interact', targetId: 'object' })
    expect(duplicate.xpAwarded).toBe(0)
    expect(duplicate.progress).toBe(inspected.progress)
  })

  it('completes the chapter and ignores events outside its active objective', () => {
    const initial = createStoryProgress(chapter)
    const wrongEvent = applyStoryEvent(chapter, initial, { kind: 'interact', targetId: 'guide' })
    expect(wrongEvent.progress).toBe(initial)

    const next = applyStoryEvent(chapter, initial, { kind: 'enterZone', targetId: 'hall' })
    const inspected = applyStoryEvent(chapter, next.progress, { kind: 'interact', targetId: 'object' })
    const completed = applyStoryEvent(chapter, inspected.progress, { kind: 'interact', targetId: 'guide' })
    expect(completed.chapterComplete).toBe(true)
    expect(completed.progress.missions.second.status).toBe('completed')
  })
})
