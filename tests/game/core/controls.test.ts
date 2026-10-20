import { describe, expect, it } from 'vitest'
import { cameraRelativeDirection } from '../../../src/game/core/controls'

describe('camera-relative movement', () => {
  it('moves forward and right relative to the camera yaw', () => {
    const forward = cameraRelativeDirection({ forward: true, backward: false, left: false, right: false }, 0)
    const right = cameraRelativeDirection({ forward: false, backward: false, left: false, right: true }, 0)
    const rotatedForward = cameraRelativeDirection(
      { forward: true, backward: false, left: false, right: false },
      Math.PI / 2,
    )

    expect(forward.x).toBeCloseTo(0)
    expect(forward.z).toBeCloseTo(-1)
    expect(right.x).toBeCloseTo(1)
    expect(right.z).toBeCloseTo(0)
    expect(rotatedForward.x).toBeCloseTo(-1)
    expect(rotatedForward.z).toBeCloseTo(0)
  })

  it('normalizes diagonal input so it does not move faster', () => {
    const direction = cameraRelativeDirection(
      { forward: true, backward: false, left: false, right: true },
      0,
    )

    expect(Math.hypot(direction.x, direction.z)).toBeCloseTo(1)
    expect(direction.x).toBeCloseTo(Math.SQRT1_2)
    expect(direction.z).toBeCloseTo(-Math.SQRT1_2)
  })

  it('returns zero when no movement key is held', () => {
    expect(cameraRelativeDirection({ forward: false, backward: false, left: false, right: false }, 1.4))
      .toEqual({ x: 0, z: 0 })
  })
})
