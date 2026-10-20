import { create } from 'zustand'
import type { CombatSnapshot } from '../game/combat/types'

export type EnemyIntent = 'idle' | 'windup' | 'active' | 'recovery'
export type ActiveOverlay = 'system' | 'dialogue' | null

interface GameHudState {
  playerHealth: number
  playerMaxHealth: number
  playerStamina: number
  playerMaxStamina: number
  playerActionState: CombatSnapshot['playerActionState']
  currentAttackLabel: string | null
  queuedInput: CombatSnapshot['queuedInput']
  enemyHealth: number
  enemyMaxHealth: number
  enemyActionState: CombatSnapshot['enemyActionState']
  enemyIntent: EnemyIntent
  dodgeReady: boolean
  dodgeRemainingMs: number
  pointerLocked: boolean
  developerArena: boolean
  statusMessage: string
  activeOverlay: ActiveOverlay
  instructorInRange: boolean
  setCombat: (snapshot: CombatSnapshot) => void
  setEnemyIntent: (intent: EnemyIntent) => void
  setPointerLocked: (locked: boolean) => void
  setDeveloperArena: (enabled: boolean) => void
  setStatusMessage: (message: string) => void
  setActiveOverlay: (overlay: ActiveOverlay) => void
  setInstructorInRange: (inRange: boolean) => void
}

export const useGameStore = create<GameHudState>((set) => ({
  playerHealth: 100,
  playerMaxHealth: 100,
  playerStamina: 100,
  playerMaxStamina: 100,
  playerActionState: 'idle',
  currentAttackLabel: null,
  queuedInput: null,
  enemyHealth: 120,
  enemyMaxHealth: 120,
  enemyActionState: 'idle',
  enemyIntent: 'idle',
  dodgeReady: true,
  dodgeRemainingMs: 0,
  pointerLocked: false,
  developerArena: false,
  statusMessage: '',
  activeOverlay: null,
  instructorInRange: false,
  setCombat: (snapshot) => set((state) => {
    const next = {
      playerHealth: snapshot.playerHealth,
      playerMaxHealth: snapshot.playerMaxHealth,
      playerStamina: Math.round(snapshot.playerStamina),
      playerMaxStamina: snapshot.playerMaxStamina,
      playerActionState: snapshot.playerActionState,
      currentAttackLabel: snapshot.currentAttackLabel,
      queuedInput: snapshot.queuedInput,
      enemyHealth: snapshot.enemyHealth,
      enemyMaxHealth: snapshot.enemyMaxHealth,
      enemyActionState: snapshot.enemyActionState,
      dodgeReady: snapshot.dodgeReady,
      dodgeRemainingMs: Math.ceil(snapshot.dodgeRemainingMs / 100) * 100,
    }
    const changed = Object.entries(next).some(([key, value]) => state[key as keyof GameHudState] !== value)
    return changed ? { ...state, ...next } : state
  }),
  setEnemyIntent: (enemyIntent) => set((state) => state.enemyIntent === enemyIntent ? state : { enemyIntent }),
  setPointerLocked: (pointerLocked) => set((state) => state.pointerLocked === pointerLocked ? state : { pointerLocked }),
  setDeveloperArena: (developerArena) => set((state) => state.developerArena === developerArena ? state : { developerArena }),
  setStatusMessage: (statusMessage) => set((state) => state.statusMessage === statusMessage ? state : { statusMessage }),
  setActiveOverlay: (activeOverlay) => set((state) => state.activeOverlay === activeOverlay ? state : { activeOverlay }),
  setInstructorInRange: (instructorInRange) => set((state) => state.instructorInRange === instructorInRange ? state : { instructorInRange }),
}))
