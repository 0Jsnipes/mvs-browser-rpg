import type { ActionState } from '../combat/types'
import type { CharacterAnimationState } from './characterRegistry'

export interface PlayerAnimationInput {
  actionState: ActionState
  attackId: string | null
  dodgeActive: boolean
  dodgeReady: boolean
  grounded: boolean
  landing: boolean
  verticalVelocity: number
  moving: boolean
  combatEngaged: boolean
}

const attackAnimationKeys: Record<string, { startup: CharacterAnimationState; active: CharacterAnimationState; recovery: CharacterAnimationState }> = {
  'light-one': { startup: 'light1Startup', active: 'light1Active', recovery: 'light1Recovery' },
  'light-two': { startup: 'light2Startup', active: 'light2Active', recovery: 'light2Recovery' },
  'light-three': { startup: 'light3Startup', active: 'light3Active', recovery: 'light3Recovery' },
  'heavy-swing': { startup: 'heavyStartup', active: 'heavyActive', recovery: 'heavyRecovery' },
  'heavy-finisher': { startup: 'finisherStartup', active: 'finisherActive', recovery: 'finisherRecovery' },
}

export function resolvePlayerAnimationState(input: PlayerAnimationInput): CharacterAnimationState {
  if (input.actionState === 'dead') return 'death'
  if (input.actionState === 'stagger') return 'stagger'
  if (input.dodgeActive) return 'dodge'

  const attackClips = input.attackId ? attackAnimationKeys[input.attackId] : undefined
  if (attackClips && (input.actionState === 'startup' || input.actionState === 'active' || input.actionState === 'recovery')) {
    return attackClips[input.actionState]
  }
  if (!input.grounded) return input.verticalVelocity > 0.15 ? 'jump' : 'fall'
  if (input.landing) return 'land'
  if (input.dodgeReady === false) return 'dodgeRecovery'
  if (input.moving) return 'walk'
  if (input.combatEngaged) return 'combatIdle'
  return 'idle'
}

export function resolveEnemyAnimationState(
  actionState: ActionState,
  phase: 'idle' | 'windup' | 'active' | 'recovery',
  disabled: boolean,
): CharacterAnimationState {
  if (disabled || actionState === 'dead') return 'death'
  if (actionState === 'stagger') return 'stagger'
  if (phase === 'windup') return 'heavyStartup'
  if (phase === 'active') return 'heavyActive'
  if (phase === 'recovery') return 'heavyRecovery'
  return 'combatIdle'
}
