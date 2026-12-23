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

export interface CameraOrbit {
  yaw: number
  pitch: number
  locked: boolean
}

export function readCameraOrbit(orbit: CameraOrbit, input: GameInputState) {
  // Some browsers dispatch a large synthetic recenter movement before
  // pointerlockchange. Discard it on acquisition and after a menu closes.
  if (input.pointerLocked && orbit.locked) {
    orbit.yaw -= input.mouseDeltaX * 0.0025
    orbit.pitch = Math.max(0.08, Math.min(0.88, orbit.pitch + input.mouseDeltaY * 0.0018))
  }
  orbit.locked = input.pointerLocked
  input.mouseDeltaX = 0
  input.mouseDeltaY = 0
}
