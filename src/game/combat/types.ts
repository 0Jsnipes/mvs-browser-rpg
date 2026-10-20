export type AttackInput = 'light' | 'heavy'

export type ActionState =
  | 'idle'
  | 'startup'
  | 'active'
  | 'recovery'
  | 'stagger'
  | 'dead'

export interface ComboWindow {
  openMs: number
  closeMs: number
}

export interface AttackDefinition {
  id: string
  label: string
  input: AttackInput
  damage: number
  reach: number
  arcRadians: number
  startupMs: number
  activeMs: number
  recoveryMs: number
  starter?: boolean
  comboWindow?: ComboWindow
  next?: Partial<Record<AttackInput, string>>
}

export interface DamageResult {
  applied: boolean
  amount: number
  targetHealth: number
}

export interface CombatSnapshot {
  playerHealth: number
  playerMaxHealth: number
  playerStamina: number
  playerMaxStamina: number
  playerActionState: ActionState
  currentAttackId: string | null
  currentAttackLabel: string | null
  queuedInput: AttackInput | null
  enemyHealth: number
  enemyMaxHealth: number
  enemyActionState: ActionState
  dodgeActive: boolean
  dodgeReady: boolean
  dodgeRemainingMs: number
  dodgeDirection: { x: number; z: number }
  playerInvulnerable: boolean
}
