import { forwardFromYaw, shortestYawDelta, yawForDirection } from '../characters/orientation'

export interface MovementKeys {
  forward: boolean
  backward: boolean
  left: boolean
  right: boolean
}

export interface HorizontalDirection {
  x: number
  z: number
}

// Visuals, movement, melee arcs and camera share a single local -Z forward.
export function forwardAt(yaw: number): HorizontalDirection {
  return forwardFromYaw(yaw)
}

export function heading(x: number, z: number, fallback = 0): number {
  return yawForDirection({ x, z }, fallback)
}

export function angleTo(yaw: number, x: number, z: number): number {
  return shortestYawDelta(yaw, heading(x, z, yaw))
}

export function turnTo(yaw: number, x: number, z: number, delta: number, rate: number): number {
  return yaw + angleTo(yaw, x, z) * (1 - Math.exp(-rate * delta))
}

export function cameraRelativeDirection(keys: MovementKeys, yaw: number): HorizontalDirection {
  const forwardInput = Number(keys.forward) - Number(keys.backward)
  const rightInput = Number(keys.right) - Number(keys.left)
  const forward = forwardAt(yaw)
  const x = forward.x * forwardInput - forward.z * rightInput
  const z = forward.z * forwardInput + forward.x * rightInput
  const length = Math.hypot(x, z)

  if (length === 0) return { x: 0, z: 0 }
  return { x: x / length, z: z / length }
}
