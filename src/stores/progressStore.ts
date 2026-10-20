import { create } from 'zustand'
import { academyTrainingQuests } from '../content/quests/academyTraining'
import { grantExperience, createInitialProfile } from '../game/progression/progression'
import type { ProgressProfile } from '../game/progression/types'
import { acceptQuest, applyQuestEvent } from '../game/quests/QuestEngine'
import type { QuestEvent } from '../game/quests/types'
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
    const quests = acceptQuest(academyTrainingQuests, current.quests, questId)
    if (quests === current.quests) return false
    const next = { ...current, quests }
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
    const result = applyQuestEvent(academyTrainingQuests, current.quests, event)
    if (result.states === current.quests) return
    const updated = grantExperience({ ...current, quests: result.states }, result.xpAwarded)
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
  resetProgress: () => {
    const profile = createInitialProfile(academyTrainingQuests)
    const saved = persist(profile, true)
    set({ ...profile, saveStatus: saved ? 'loaded' : 'unavailable', recoveryMessage: null })
    useGameStore.getState().setStatusMessage('NEW GAME // PROTOTYPE PROGRESS RESET')
  },
}))
