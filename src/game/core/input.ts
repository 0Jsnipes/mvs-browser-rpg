import type { AttackInput } from '../combat/types'

export interface GameInputState {
  keys: {
    forward: boolean
    backward: boolean
    left: boolean
    right: boolean
  }
  pointerLocked: boolean
  mouseDeltaX: number
  mouseDeltaY: number
  jumpQueued: boolean
  dodgeQueued: boolean
  pendingAttacks: AttackInput[]
  resetEnemyQueued: boolean
  resetPlayerQueued: boolean
}

export function createGameInput(): GameInputState {
  return {
    keys: { forward: false, backward: false, left: false, right: false },
    pointerLocked: false,
    mouseDeltaX: 0,
    mouseDeltaY: 0,
    jumpQueued: false,
    dodgeQueued: false,
    pendingAttacks: [],
    resetEnemyQueued: false,
    resetPlayerQueued: false,
  }
}
