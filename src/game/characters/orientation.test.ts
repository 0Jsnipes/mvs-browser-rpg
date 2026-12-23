import { describe, expect, it } from 'vitest'
import {
  CHARACTER_FORWARD,
  NEUTRAL_CHARACTER_BODY_ROTATION,
  forwardFromYaw,
  shortestYawDelta,
  yawForDirection,
  yawTowardPosition,
} from './orientation'

describe('character orientation convention', () => {
  it('defines local negative Z as forward', () => {
    expect(CHARACTER_FORWARD).toEqual({ x: 0, z: -1 })
    expect(forwardFromYaw(0)).toEqual({ x: -0, z: -1 })
  })

  it('turns the negative-Z model toward each world direction', () => {
    const cases = [
      { direction: { x: 0, z: -1 }, expected: { x: 0, z: -1 } },
      { direction: { x: 0, z: 1 }, expected: { x: 0, z: 1 } },
      { direction: { x: 1, z: 0 }, expected: { x: 1, z: 0 } },
      { direction: { x: -1, z: 0 }, expected: { x: -1, z: 0 } },
    ]

    for (const { direction, expected } of cases) {
      const facing = forwardFromYaw(yawForDirection(direction))
      expect(facing.x).toBeCloseTo(expected.x)
      expect(facing.z).toBeCloseTo(expected.z)
    }
  })

  it('faces toward a target and keeps its current yaw for a zero-length direction', () => {
    expect(yawTowardPosition({ x: 0, z: 0 }, { x: 0, z: 1 })).toBeCloseTo(Math.PI)
    expect(yawForDirection({ x: 0, z: 0 }, 0.75)).toBe(0.75)
  })

  it('uses the shortest turn across the -PI/PI boundary', () => {
    expect(shortestYawDelta(Math.PI - 0.1, -Math.PI + 0.1)).toBeCloseTo(0.2)
  })

  it('keeps the physics-body facing neutral so visual yaw is applied once', () => {
    expect(NEUTRAL_CHARACTER_BODY_ROTATION).toEqual({ x: 0, y: 0, z: 0, w: 1 })
  })
})
