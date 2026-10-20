import { describe, expect, it } from 'vitest'
import { resolveEnemyAnimationState, resolvePlayerAnimationState } from './animationState'

const neutral = {
  actionState: 'idle' as const,
  attackId: null,
  dodgeActive: false,
  dodgeReady: true,
  grounded: true,
  landing: false,
  verticalVelocity: 0,
  moving: false,
  combatEngaged: false,
}

describe('character animation state mapping', () => {
  it('maps each combat window to a distinct light or heavy clip state', () => {
    expect(resolvePlayerAnimationState({ ...neutral, attackId: 'light-one', actionState: 'startup' })).toBe('light1Startup')
    expect(resolvePlayerAnimationState({ ...neutral, attackId: 'light-two', actionState: 'active' })).toBe('light2Active')
    expect(resolvePlayerAnimationState({ ...neutral, attackId: 'light-three', actionState: 'recovery' })).toBe('light3Recovery')
    expect(resolvePlayerAnimationState({ ...neutral, attackId: 'heavy-swing', actionState: 'active' })).toBe('heavyActive')
    expect(resolvePlayerAnimationState({ ...neutral, attackId: 'heavy-finisher', actionState: 'active' })).toBe('finisherActive')
  })

  it('prioritizes fatal, stagger, dodge, and movement states', () => {
    expect(resolvePlayerAnimationState({ ...neutral, actionState: 'dead' })).toBe('death')
    expect(resolvePlayerAnimationState({ ...neutral, actionState: 'stagger' })).toBe('stagger')
    expect(resolvePlayerAnimationState({ ...neutral, dodgeActive: true })).toBe('dodge')
    expect(resolvePlayerAnimationState({ ...neutral, grounded: false, verticalVelocity: 2 })).toBe('jump')
    expect(resolvePlayerAnimationState({ ...neutral, grounded: false, verticalVelocity: -2 })).toBe('fall')
    expect(resolvePlayerAnimationState({ ...neutral, moving: true })).toBe('walk')
  })

  it('selects idle, combat idle, landing, and dodge recovery states', () => {
    expect(resolvePlayerAnimationState(neutral)).toBe('idle')
    expect(resolvePlayerAnimationState({ ...neutral, combatEngaged: true })).toBe('combatIdle')
    expect(resolvePlayerAnimationState({ ...neutral, landing: true })).toBe('land')
    expect(resolvePlayerAnimationState({ ...neutral, dodgeReady: false })).toBe('dodgeRecovery')
  })

  it('maps enemy telegraph, active, recovery, stagger, and defeat states', () => {
    expect(resolveEnemyAnimationState('idle', 'windup', false)).toBe('heavyStartup')
    expect(resolveEnemyAnimationState('idle', 'active', false)).toBe('heavyActive')
    expect(resolveEnemyAnimationState('idle', 'recovery', false)).toBe('heavyRecovery')
    expect(resolveEnemyAnimationState('stagger', 'idle', false)).toBe('stagger')
    expect(resolveEnemyAnimationState('dead', 'idle', true)).toBe('death')
  })
})
