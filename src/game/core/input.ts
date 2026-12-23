import type { AttackInput } from '../combat/types'
import { cameraRelativeDirection, forwardAt } from './controls'

export interface GameInputState {
  keys: {
    forward: boolean
    backward: boolean
    left: boolean
    right: boolean
  }
  stick: { x: number; z: number }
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
    stick: { x: 0, z: 0 },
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

// Menu transitions cancel held actions but must not swallow a requested
// recovery or target reset queued for the first unpaused simulation step.
export function setInputActive(input: GameInputState, active: boolean) {
  input.pointerLocked = active
  if (active) return
  input.keys = { forward: false, backward: false, left: false, right: false }
  input.stick.x = input.stick.z = 0
  input.mouseDeltaX = input.mouseDeltaY = 0
  input.jumpQueued = input.dodgeQueued = false
  input.pendingAttacks.length = 0
}

export function readMovement(input: GameInputState, yaw: number) {
  if (!input.pointerLocked) return { x: 0, z: 0 }
  const { x, z } = input.stick
  const length = Math.hypot(x, z)
  if (length <= 0.12) return cameraRelativeDirection(input.keys, yaw)

  // Stick-down is positive Z in screen space. Preserve the analog speed
  // between the central dead zone and the circular edge of the stick.
  const forward = forwardAt(yaw)
  const scale = Math.min(1, (length - 0.12) / 0.88) / length
  return {
    x: (-forward.x * z - forward.z * x) * scale,
    z: (-forward.z * z + forward.x * x) * scale,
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
