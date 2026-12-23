/** Baseline movement and follow rates for the more deliberate third-person feel. */
export const GAMEPLAY_PACING = {
  storyWalkSpeed: 3,
  combatWalkSpeed: 3.2,
  dodgeSpeed: 7.8,
  cameraFollowSpeed: 5,
  movementAcceleration: 28,
  characterTurnSpeed: 8,
  armFollowSpeed: 8,
} as const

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
