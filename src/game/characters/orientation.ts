import type { HorizontalDirection } from '../core/controls'

/** Character model assets face local negative Z in the game world. */
export const CHARACTER_FORWARD = { x: 0, z: -1 } as const

/** Physics bodies stay yaw-neutral; the visual pivot owns character facing. */
export const NEUTRAL_CHARACTER_BODY_ROTATION = { x: 0, y: 0, z: 0, w: 1 } as const

export interface HorizontalPosition {
  x: number
  z: number
}

export function yawForDirection(direction: HorizontalDirection, fallbackYaw = 0): number {
  if (Math.hypot(direction.x, direction.z) < 1e-6) return fallbackYaw
  const horizontal = direction.x === 0 ? 0 : -direction.x
  return Math.atan2(horizontal, -direction.z)
}

export function yawTowardPosition(
  from: HorizontalPosition,
  to: HorizontalPosition,
  fallbackYaw = 0,
): number {
  return yawForDirection({ x: to.x - from.x, z: to.z - from.z }, fallbackYaw)
}

export function shortestYawDelta(currentYaw: number, targetYaw: number): number {
  return Math.atan2(Math.sin(targetYaw - currentYaw), Math.cos(targetYaw - currentYaw))
}

export function forwardFromYaw(yaw: number): HorizontalDirection {
  return { x: -Math.sin(yaw), z: -Math.cos(yaw) }
}
