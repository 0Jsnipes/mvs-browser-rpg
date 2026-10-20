import { describe, expect, it } from 'vitest'
import { applyStoryEvent, createStoryProgress } from '../../../src/game/story/StoryEngine'
import type { StoryChapterDefinition } from '../../../src/game/story/types'
import { openingChapter } from '../../../src/content/story/openingChapter'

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

  it('plays the verified opening sequence through the assessment announcement and awards the water quest once', () => {
    let progress = createStoryProgress(openingChapter)
    let xpAwarded = 0
    const play = (kind: 'interact' | 'enterZone' | 'dialogueChoice' | 'cutsceneCompleted', targetId: string) => {
      const result = applyStoryEvent(openingChapter, progress, { kind, targetId })
      progress = result.progress
      xpAwarded += result.xpAwarded
      return result
    }

    play('enterZone', 'hallway-incident')
    play('cutsceneCompleted', 'hallway-confrontation')
    play('interact', 'inherited-book')
    play('cutsceneCompleted', 'book-awakening')
    play('cutsceneCompleted', 'system-awakening')
    expect(play('interact', 'water-bottles').xpAwarded).toBe(5)
    play('dialogueChoice', 'depart-with-griff')
    play('enterZone', 'sunlight-zone')
    play('cutsceneCompleted', 'sunlight-effect')
    play('interact', 'bus-door')
    play('cutsceneCompleted', 'bus-transit')
    const ending = play('cutsceneCompleted', 'academy-arrival')

    expect(ending.chapterComplete).toBe(true)
    expect(progress.flags).toContain('assessment-announced')
    expect(xpAwarded).toBe(5)
    expect(ending.progress.missions['academy-arrival'].status).toBe('completed')
  })

  it('returns a story combat mission to its next mission when its configured encounter completes', () => {
    const combatChapter: StoryChapterDefinition = {
      id: 'combat-transition-fixture',
      title: 'Combat transition fixture',
      missions: [
        {
          id: 'encounter', title: 'Encounter', summary: '', locationId: 'combat-arena', activity: 'combat',
          objectives: [{ id: 'win', description: 'Complete the encounter', event: { kind: 'combatCompleted', targetId: 'fixture-encounter' } }],
          nextMissionId: 'return-to-story',
        },
        { id: 'return-to-story', title: 'Continue', summary: '', locationId: 'story-scene', objectives: [{ id: 'continue', description: '', event: { kind: 'interact', targetId: 'continue' } }] },
      ],
    }
    const initial = createStoryProgress(combatChapter)
    const completed = applyStoryEvent(combatChapter, initial, { kind: 'combatCompleted', targetId: 'fixture-encounter' })
    expect(completed.progress.missionId).toBe('return-to-story')
    expect(completed.progress.missions.encounter.status).toBe('completed')
  })

  it('runs the sunlight avoidance quest alongside the chapter and awards its delayed reward once', () => {
    let progress = createStoryProgress(openingChapter)
    const play = (kind: 'interact' | 'enterZone' | 'dialogueChoice' | 'cutsceneCompleted', targetId: string, occurredAt?: number) => {
      const result = applyStoryEvent(openingChapter, progress, { kind, targetId, occurredAt }, undefined, [openingChapter])
      progress = result.progress
      return result
    }
    play('enterZone', 'hallway-incident')
    play('cutsceneCompleted', 'hallway-confrontation')
    play('interact', 'inherited-book')
    play('cutsceneCompleted', 'book-awakening')
    play('cutsceneCompleted', 'system-awakening')
    play('interact', 'water-bottles')
    play('dialogueChoice', 'depart-with-griff')
    play('enterZone', 'sunlight-zone')
    const started = play('cutsceneCompleted', 'sunlight-effect', 1_000)
    const timer = openingChapter.missions.flatMap((mission) => mission.objectives)
      .find((objective) => objective.startsTimedObjective)?.startsTimedObjective
    expect(timer).toBeDefined()
    expect(started.progress.timedObjectives[timer!.id]).toEqual({ startedAt: 1_000, completed: false })

    play('interact', 'bus-door')
    play('cutsceneCompleted', 'bus-transit')
    play('cutsceneCompleted', 'academy-arrival')
    const early = applyStoryEvent(openingChapter, progress, {
      kind: 'timerElapsed', targetId: timer!.id, occurredAt: 1_000 + timer!.durationMs - 1,
    }, undefined, [openingChapter])
    expect(early.progress).toBe(progress)

    const completed = applyStoryEvent(openingChapter, progress, {
      kind: 'timerElapsed', targetId: timer!.id, occurredAt: 1_000 + timer!.durationMs,
    }, undefined, [openingChapter])
    expect(completed).toMatchObject({ xpAwarded: 5, advancedObjective: true, chapterComplete: true })
    expect(completed.progress.timedObjectives[timer!.id].completed).toBe(true)
    expect(completed.progress.flags).toContain('sunlight-quest-complete')
    const repeated = applyStoryEvent(openingChapter, completed.progress, {
      kind: 'timerElapsed', targetId: timer!.id, occurredAt: 1_000 + timer!.durationMs + 1,
    }, undefined, [openingChapter])
    expect(repeated.xpAwarded).toBe(0)
  })

  it('transitions to a registered next chapter while retaining completed chapter and mission ids', () => {
    const first: StoryChapterDefinition = {
      id: 'first-chapter', title: 'First', nextChapterId: 'second-chapter', missions: [
        { id: 'first-mission', title: 'First mission', summary: '', locationId: 'hall', objectives: [{ id: 'done', description: '', event: { kind: 'interact', targetId: 'finish' } }] },
      ],
    }
    const second: StoryChapterDefinition = {
      id: 'second-chapter', title: 'Second', missions: [
        { id: 'second-mission', title: 'Second mission', summary: '', locationId: 'yard', objectives: [{ id: 'start', description: '', event: { kind: 'interact', targetId: 'start' } }] },
      ],
    }
    const transition = applyStoryEvent(first, createStoryProgress(first), { kind: 'interact', targetId: 'finish' }, second, [first, second])
    expect(transition.progress).toMatchObject({
      chapterId: second.id,
      missionId: 'second-mission',
      completedMissionIds: ['first-mission'],
      completedChapterIds: ['first-chapter'],
    })
  })
})
