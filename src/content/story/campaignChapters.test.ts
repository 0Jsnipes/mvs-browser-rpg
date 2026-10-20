import { describe, expect, it } from 'vitest'
import { campaignDialogues } from '../dialogue/campaignDialogues'
import { storyDialogues } from '../dialogue/storyDialogues'
import { storyChapters } from './chapters'
import { storyCutscenes } from './cutscenes'
import { storyInteractions } from './interactions'
import { applyStoryEvent, createStoryProgress, getActiveStoryObjective } from '../../game/story/StoryEngine'
import { resolveStoryDialogueChoice } from '../../game/dialogue/storyDialogue'
import { academyTrainingQuests } from '../quests/academyTraining'
import { createInitialProfile } from '../../game/progression/progression'
import { decodeSave, encodeSave } from '../../game/saves/saveCodec'

describe('story campaign', () => {
  it('wires every objective to a registered cutscene, interaction, or combat encounter', () => {
    for (const chapter of storyChapters) {
      for (const mission of chapter.missions) {
        for (const objective of mission.objectives) {
          if (objective.event.kind === 'cutsceneCompleted') {
            expect(storyCutscenes.some((cutscene) => cutscene.id === objective.event.targetId), objective.event.targetId).toBe(true)
          } else if (objective.event.kind === 'dialogueChoice') {
            const interaction = storyInteractions.find((item) => item.eventTargetId === objective.event.targetId)
            expect(interaction?.dialogueId && storyDialogues[interaction.dialogueId], objective.event.targetId).toBeTruthy()
          } else if (objective.event.kind === 'enterZone' || objective.event.kind === 'interact') {
            expect(storyInteractions.some((item) => item.id === objective.event.targetId), objective.event.targetId).toBe(true)
          } else if (objective.event.kind === 'combatCompleted') {
            expect(mission.activity).toBe('combat')
            expect(mission.combatEncounter).toBeTruthy()
          }
        }
      }
    }
  })

  it('advances the campaign through the opening of the Dalki war and awards its configured XP', () => {
    let progress = createStoryProgress(storyChapters[1])
    let xpAwarded = 0

    for (const chapter of storyChapters.slice(1)) {
      expect(progress.chapterId).toBe(chapter.id)
      const nextChapter = chapter.nextChapterId
        ? storyChapters.find((item) => item.id === chapter.nextChapterId)
        : undefined

      for (const mission of chapter.missions) {
        for (const objective of mission.objectives) {
          expect(getActiveStoryObjective(chapter, progress)?.id).toBe(objective.id)
          const result = applyStoryEvent(chapter, progress, objective.event, nextChapter, storyChapters)
          expect(result.advancedObjective, objective.id).toBe(true)
          xpAwarded += result.xpAwarded
          progress = result.progress
        }
      }
    }

    expect(progress.chapterId).toBe('dalki-war')
    expect(progress.missionId).toBeNull()
    expect(progress.flags).toContain('dalki-war-begins')
    expect(progress.flags).toContain('first-war-engagement-held')
    expect(xpAwarded).toBe(230)
  })

  it('preserves both response branches in registered story dialogues', () => {
    for (const graph of Object.values(campaignDialogues)) {
      const opening = graph.nodes[graph.startNodeId]
      expect(opening.choices).toHaveLength(2)
      for (const choice of opening.choices) {
        const branch = resolveStoryDialogueChoice(graph, opening.id, choice.id)
        expect(branch.nodeId).toBeTruthy()
        const response = graph.nodes[branch.nodeId!]
        const continueResult = resolveStoryDialogueChoice(graph, response.id, response.choices[0].id)
        expect(continueResult.event?.kind).toBe('dialogueChoice')
        expect(continueResult.event?.targetId).toBe(graph.id)
      }
    }
  })

  it('saves the new war chapter and persistent campaign flags', () => {
    const initial = createInitialProfile(academyTrainingQuests)
    const warChapter = storyChapters.find((chapter) => chapter.id === 'dalki-war')!
    const warProgress = createStoryProgress(warChapter)
    const profile = {
      ...initial,
      level: 3,
      xp: 240,
      story: {
        ...warProgress,
        missionId: 'first-war-front',
        flags: ['dalki-war-begins', 'first-war-engagement-held'],
        missions: {
          ...warProgress.missions,
          'full-war-alert': { status: 'completed' as const, objectiveIndex: 1 },
          'first-war-front': { status: 'active' as const, objectiveIndex: 2 },
        },
      },
      unlockedSkillIds: ['blood-swipe', 'shadow-step'],
    }

    const loaded = decodeSave(encodeSave(profile))
    expect(loaded.status).toBe('loaded')
    expect(loaded.profile.story.chapterId).toBe('dalki-war')
    expect(loaded.profile.story.flags).toEqual(['dalki-war-begins', 'first-war-engagement-held'])
    expect(loaded.profile.unlockedSkillIds).toEqual(['blood-swipe', 'shadow-step'])
  })
})
