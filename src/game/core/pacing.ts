/** Baseline movement and follow rates for the more deliberate third-person feel. */
export const GAMEPLAY_PACING = {
  storyWalkSpeed: 3,
  combatWalkSpeed: 3.2,
  dodgeSpeed: 7.8,
  cameraFollowSpeed: 5,
  movementAcceleration: 28,
  characterTurnSpeed: 15,
  armFollowSpeed: 17,
} as const

// A long render stall must not erase an entire strike, dodge or warning.
// Rapier advances at most 0.5 s per render. Keep horizontal travel in sync
// with the shorter combat interval when a frame exceeds the hit window.
export function combatFrame(elapsed: number) {
  const physicsSeconds = Math.min(0.5, Math.max(0, elapsed))
  const delta = Math.min(0.15, physicsSeconds)
  return { delta, velocityScale: physicsSeconds > 0 ? delta / physicsSeconds : 1 }
}

export interface HorizontalVelocity {
  x: number
  z: number
}

/** Exponential approach keeps acceleration consistent across frame rates. */
export function approachHorizontalVelocity(
  current: HorizontalVelocity,
  target: HorizontalVelocity,
  acceleration: number,
  deltaSeconds: number,
): HorizontalVelocity {
  const blend = 1 - Math.exp(-Math.max(0, acceleration) * Math.max(0, deltaSeconds))
  return {
    x: current.x + (target.x - current.x) * blend,
    z: current.z + (target.z - current.z) * blend,
  }
}
