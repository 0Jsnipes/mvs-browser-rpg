import { describe, expect, it } from 'vitest'
import { approachHorizontalVelocity } from './pacing'

function simulate(secondsPerStep: number, steps: number) {
  let velocity = { x: 0, z: 0 }
  for (let step = 0; step < steps; step += 1) {
    velocity = approachHorizontalVelocity(velocity, { x: 3.2, z: -1.6 }, 28, secondsPerStep)
  }
  return velocity
}

describe('frame-rate independent movement pacing', () => {
  it('reaches the same velocity after one second at 30 and 60 FPS', () => {
    const at30Fps = simulate(1 / 30, 30)
    const at60Fps = simulate(1 / 60, 60)
    expect(at30Fps.x).toBeCloseTo(at60Fps.x, 10)
    expect(at30Fps.z).toBeCloseTo(at60Fps.z, 10)
  })

  it('accelerates and decelerates without overshooting the requested velocity', () => {
    const accelerating = approachHorizontalVelocity({ x: 0, z: 0 }, { x: 3.2, z: 0 }, 28, 1 / 60)
    const stopping = approachHorizontalVelocity({ x: 3.2, z: 0 }, { x: 0, z: 0 }, 28, 1 / 60)
    expect(accelerating.x).toBeGreaterThan(0)
    expect(accelerating.x).toBeLessThan(3.2)
    expect(stopping.x).toBeGreaterThan(0)
    expect(stopping.x).toBeLessThan(3.2)
  })
})
