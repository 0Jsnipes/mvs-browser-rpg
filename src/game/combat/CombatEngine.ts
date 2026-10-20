import { applyDamage } from './damage'
import type {
  ActionState,
  AttackDefinition,
  AttackInput,
  CombatSnapshot,
  DamageResult,
} from './types'

interface AttackRuntime {
  definition: AttackDefinition
  startedAt: number
  phaseEndsAt: number
  hasHit: boolean
  queuedInput: AttackInput | null
}

interface CombatOptions {
  playerMaxHealth?: number
  playerMaxStamina?: number
  enemyMaxHealth?: number
  dodgeCooldownMs?: number
  dodgeDurationMs?: number
  dodgeInvulnerabilityMs?: number
  dodgeStaminaCost?: number
  staminaRegenerationPerSecond?: number
  staggerDurationMs?: number
}

const DEFAULT_OPTIONS: Required<CombatOptions> = {
  playerMaxHealth: 100,
  playerMaxStamina: 100,
  enemyMaxHealth: 120,
  dodgeCooldownMs: 1100,
  dodgeDurationMs: 340,
  dodgeInvulnerabilityMs: 250,
  dodgeStaminaCost: 25,
  staminaRegenerationPerSecond: 18,
  staggerDurationMs: 440,
}

export class CombatEngine {
  private readonly attacks: Record<string, AttackDefinition>
  private readonly options: Required<CombatOptions>
  private playerHealth: number
  private playerStamina: number
  private playerState: ActionState = 'idle'
  private playerAttack: AttackRuntime | null = null
  private playerStaggerEndsAt = 0
  private enemyHealth: number
  private enemyState: ActionState = 'idle'
  private dodgeEndsAt = 0
  private dodgeCooldownEndsAt = 0
  private dodgeInvulnerableEndsAt = 0
  private dodgeDirection = { x: 0, z: -1 }
  private lastUpdatedAt = 0

  constructor(attacks: Record<string, AttackDefinition>, options: CombatOptions = {}) {
    this.attacks = attacks
    this.options = { ...DEFAULT_OPTIONS, ...options }
    this.playerHealth = this.options.playerMaxHealth
    this.playerStamina = this.options.playerMaxStamina
    this.enemyHealth = this.options.enemyMaxHealth
  }

  requestAttack(input: AttackInput, now: number): boolean {
    this.tick(now)

    if (this.playerState === 'dead' || this.playerState === 'stagger') return false

    if (this.playerState === 'idle') {
      const starter = Object.values(this.attacks).find(
        (attack) => attack.input === input && attack.starter,
      )
      if (!starter) return false
      this.startAttack(starter, now)
      return true
    }

    const current = this.playerAttack
    const window = current?.definition.comboWindow
    if (!current || !window || current.queuedInput) return false

    const elapsed = now - current.startedAt
    if (elapsed < window.openMs || elapsed > window.closeMs) return false
    if (!current.definition.next?.[input]) return false

    current.queuedInput = input
    return true
  }

  requestDodge(now: number, direction = { x: 0, z: -1 }): boolean {
    this.tick(now)
    if (
      this.playerState === 'dead' ||
      this.playerState === 'stagger' ||
      now < this.dodgeCooldownEndsAt ||
      this.playerStamina < this.options.dodgeStaminaCost
    ) {
      return false
    }

    this.playerStamina -= this.options.dodgeStaminaCost
    this.dodgeEndsAt = now + this.options.dodgeDurationMs
    this.dodgeCooldownEndsAt = now + this.options.dodgeCooldownMs
    this.dodgeInvulnerableEndsAt = now + this.options.dodgeInvulnerabilityMs
    const length = Math.hypot(direction.x, direction.z) || 1
    this.dodgeDirection = { x: direction.x / length, z: direction.z / length }
    return true
  }

  tryPlayerHit(distance: number, targetAngleRadians: number, now: number): DamageResult | null {
    this.tick(now)
    const attack = this.playerAttack
    if (
      this.playerState !== 'active' ||
      !attack ||
      attack.hasHit ||
      this.enemyState === 'dead' ||
      distance > attack.definition.reach ||
      Math.abs(targetAngleRadians) > attack.definition.arcRadians / 2
    ) {
      return null
    }

    attack.hasHit = true
    const damage = applyDamage(
      { current: this.enemyHealth, maximum: this.options.enemyMaxHealth },
      attack.definition.damage,
    )
    this.enemyHealth = damage.targetHealth
    if (this.enemyHealth === 0) this.enemyState = 'dead'
    return damage
  }

  damagePlayer(amount: number, now: number): DamageResult {
    this.tick(now)
    if (
      this.playerHealth === 0 ||
      now < this.dodgeInvulnerableEndsAt
    ) {
      return { applied: false, amount: 0, targetHealth: this.playerHealth }
    }

    const damage = applyDamage(
      { current: this.playerHealth, maximum: this.options.playerMaxHealth },
      amount,
    )
    this.playerHealth = damage.targetHealth
    if (this.playerHealth === 0) {
      this.playerState = 'dead'
      this.playerAttack = null
    } else if (damage.applied) {
      this.playerState = 'stagger'
      this.playerStaggerEndsAt = now + this.options.staggerDurationMs
      this.playerAttack = null
    }
    return damage
  }

  resetEnemy(): void {
    this.enemyHealth = this.options.enemyMaxHealth
    this.enemyState = 'idle'
  }

  resetPlayer(): void {
    this.playerHealth = this.options.playerMaxHealth
    this.playerStamina = this.options.playerMaxStamina
    this.playerState = 'idle'
    this.playerAttack = null
    this.playerStaggerEndsAt = 0
    this.dodgeEndsAt = 0
    this.dodgeCooldownEndsAt = 0
    this.dodgeInvulnerableEndsAt = 0
  }

  getSnapshot(now: number): CombatSnapshot {
    this.tick(now)
    const currentAttack = this.playerAttack?.definition ?? null
    return {
      playerHealth: this.playerHealth,
      playerMaxHealth: this.options.playerMaxHealth,
      playerStamina: this.playerStamina,
      playerMaxStamina: this.options.playerMaxStamina,
      playerActionState: this.playerState,
      currentAttackId: currentAttack?.id ?? null,
      currentAttackLabel: currentAttack?.label ?? null,
      queuedInput: this.playerAttack?.queuedInput ?? null,
      enemyHealth: this.enemyHealth,
      enemyMaxHealth: this.options.enemyMaxHealth,
      enemyActionState: this.enemyState,
      dodgeActive: now < this.dodgeEndsAt,
      dodgeReady: now >= this.dodgeCooldownEndsAt,
      dodgeRemainingMs: Math.max(0, this.dodgeCooldownEndsAt - now),
      dodgeDirection: { ...this.dodgeDirection },
      playerInvulnerable: now < this.dodgeInvulnerableEndsAt,
    }
  }

  private startAttack(definition: AttackDefinition, startedAt: number): void {
    this.playerState = 'startup'
    this.playerAttack = {
      definition,
      startedAt,
      phaseEndsAt: startedAt + definition.startupMs,
      hasHit: false,
      queuedInput: null,
    }
  }

  private tick(now: number): void {
    const elapsed = Math.max(0, now - this.lastUpdatedAt)
    this.playerStamina = Math.min(
      this.options.playerMaxStamina,
      this.playerStamina + (elapsed / 1000) * this.options.staminaRegenerationPerSecond,
    )
    this.lastUpdatedAt = Math.max(this.lastUpdatedAt, now)

    if (this.playerState === 'stagger' && now >= this.playerStaggerEndsAt) {
      this.playerState = 'idle'
    }

    while (this.playerAttack && now >= this.playerAttack.phaseEndsAt) {
      const attack = this.playerAttack
      const phaseEndedAt = attack.phaseEndsAt

      if (this.playerState === 'startup') {
        this.playerState = 'active'
        attack.phaseEndsAt = phaseEndedAt + attack.definition.activeMs
      } else if (this.playerState === 'active') {
        this.playerState = 'recovery'
        attack.phaseEndsAt = phaseEndedAt + attack.definition.recoveryMs
      } else if (this.playerState === 'recovery') {
        const nextId = attack.queuedInput
          ? attack.definition.next?.[attack.queuedInput]
          : undefined
        const nextAttack = nextId ? this.attacks[nextId] : undefined
        this.playerAttack = null
        this.playerState = 'idle'
        if (nextAttack) this.startAttack(nextAttack, phaseEndedAt)
      } else {
        this.playerAttack = null
      }
    }
  }
}
