import { create } from 'zustand'
import { academyTrainingQuests } from '../content/quests/academyTraining'
import { getStoryChapter, storyChapters } from '../content/story/chapters'
import { grantExperience, createInitialProfile, unlockAvailableAbilities } from '../game/progression/progression'
import type { ProgressProfile } from '../game/progression/types'
import { acceptQuest, applyQuestEvent } from '../game/quests/QuestEngine'
import type { QuestEvent } from '../game/quests/types'
import { applyStoryEvent } from '../game/story/StoryEngine'
import type { StoryEvent } from '../game/story/types'
import { loadSave, writeSave, type SaveLoadStatus, type StorageLike } from '../game/saves/saveCodec'
import { useGameStore } from './gameStore'

function browserStorage(): StorageLike | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage
  } catch {
    return undefined
  }
}

const initialLoad = loadSave(browserStorage(), academyTrainingQuests)

interface ProgressState extends ProgressProfile {
  saveStatus: SaveLoadStatus
  recoveryMessage: string | null
  startQuest: (questId: string) => boolean
  dispatchQuestEvent: (event: QuestEvent) => void
  dispatchStoryEvent: (event: StoryEvent) => void
  resetProgress: () => void
}

function persist(profile: ProgressProfile, overwriteNewerVersion = false): boolean {
  return writeSave(browserStorage(), profile, overwriteNewerVersion)
}

export const useProgressStore = create<ProgressState>((set, get) => ({
  ...initialLoad.profile,
  saveStatus: initialLoad.status,
  recoveryMessage: initialLoad.message ?? null,
  startQuest: (questId) => {
    const current = get()
    const quests = acceptQuest(academyTrainingQuests, current.developerArena.quests, questId)
    if (quests === current.developerArena.quests) return false
    const next = { ...current, developerArena: { ...current.developerArena, quests } }
    const saved = persist(next)
    const preserveUnsupportedSave = current.saveStatus === 'unsupported'
    set({
      ...next,
      saveStatus: preserveUnsupportedSave ? 'unsupported' : saved ? 'loaded' : 'unavailable',
      recoveryMessage: preserveUnsupportedSave ? current.recoveryMessage : null,
    })
    const quest = academyTrainingQuests.find((item) => item.id === questId)
    useGameStore.getState().setStatusMessage(`QUEST ACCEPTED // ${quest?.title ?? questId}`)
    return true
  },
  dispatchQuestEvent: (event) => {
    const current = get()
    const result = applyQuestEvent(academyTrainingQuests, current.developerArena.quests, event)
    if (result.states === current.developerArena.quests) return
    const updated = unlockAvailableAbilities(grantExperience({
      ...current,
      developerArena: { ...current.developerArena, quests: result.states },
    }, result.xpAwarded))
    const saved = persist(updated)
    const preserveUnsupportedSave = current.saveStatus === 'unsupported'
    set({
      ...updated,
      saveStatus: preserveUnsupportedSave ? 'unsupported' : saved ? 'loaded' : 'unavailable',
      recoveryMessage: preserveUnsupportedSave ? current.recoveryMessage : null,
    })
    if (result.completedQuestIds.length > 0) {
      const rewardText = result.xpAwarded > 0 ? ` +${result.xpAwarded} XP` : ''
      useGameStore.getState().setStatusMessage(`QUEST COMPLETE // ${result.completedQuestIds.join(', ')}${rewardText}`)
    } else if (result.advancedObjective) {
      useGameStore.getState().setStatusMessage('QUEST OBJECTIVE UPDATED')
    }
  },
  dispatchStoryEvent: (event) => {
    const current = get()
    const chapter = getStoryChapter(current.story.chapterId)
    if (!chapter) return
    const nextChapter = chapter.nextChapterId ? getStoryChapter(chapter.nextChapterId) : undefined
    const result = applyStoryEvent(chapter, current.story, event, nextChapter, storyChapters)
    if (!result.advancedObjective) return
    const updated = unlockAvailableAbilities(grantExperience({ ...current, story: result.progress }, result.xpAwarded))
    const saved = persist(updated)
    const preserveUnsupportedSave = current.saveStatus === 'unsupported'
    set({
      ...updated,
      saveStatus: preserveUnsupportedSave ? 'unsupported' : saved ? 'loaded' : 'unavailable',
      recoveryMessage: preserveUnsupportedSave ? current.recoveryMessage : null,
    })
    if (result.xpAwarded > 0) {
      useGameStore.getState().setStatusMessage(`STORY REWARD // +${result.xpAwarded} XP`)
    } else if (result.missionCompleted) {
      useGameStore.getState().setStatusMessage(result.chapterComplete ? 'CHAPTER COMPLETE' : 'MISSION COMPLETE')
    } else {
      useGameStore.getState().setStatusMessage('STORY OBJECTIVE UPDATED')
    }
  },
  resetProgress: () => {
    const profile = createInitialProfile(academyTrainingQuests)
    const saved = persist(profile, true)
    set({ ...profile, saveStatus: saved ? 'loaded' : 'unavailable', recoveryMessage: null })
    useGameStore.getState().setStatusMessage('NEW GAME // PROTOTYPE PROGRESS RESET')
  },
}))
