import { describe, expect, it } from 'vitest'
import { createGameInput, readMovement, setInputActive } from '../../../src/game/core/input'

describe('Academy input', () => {
  it('moves the stick relative to the camera and preserves analog speed', () => {
    const input = createGameInput()
    setInputActive(input, true)
    input.stick.z = -0.56
    expect(readMovement(input, 0).z).toBeCloseTo(-0.5)
    expect(readMovement(input, Math.PI / 2).x).toBeCloseTo(-0.5)
    input.stick = { x: 1, z: 0 }
    expect(readMovement(input, Math.PI / 2).z).toBeCloseTo(-1)
    input.stick = { x: 1, z: -1 }
    const { x, z } = readMovement(input, 0)
    expect(Math.hypot(x, z)).toBeCloseTo(1)
  })

  it('ignores tiny touches and accepts physical keys on hybrid devices', () => {
    const input = createGameInput()
    input.keys.forward = true
    expect(readMovement(input, 0)).toEqual({ x: 0, z: 0 })
    setInputActive(input, true)
    input.stick = { x: 0.05, z: 0.04 }
    expect(readMovement(input, 0).z).toBe(-1)
    input.keys.forward = false
    expect(readMovement(input, 0)).toEqual({ x: 0, z: 0 })
  })

  it('resumes with clean controls and preserves queued resets', () => {
    const input = createGameInput()
    setInputActive(input, true)
    input.keys.right = true
    input.stick.z = 1
    input.jumpQueued = input.dodgeQueued = true
    input.mouseDeltaX = 68
    input.mouseDeltaY = 14
    input.pendingAttacks.push('light')
    input.resetPlayerQueued = input.resetEnemyQueued = true
    setInputActive(input, false)
    expect(input).toEqual({ ...createGameInput(), resetPlayerQueued: true, resetEnemyQueued: true })
  })
})
