import { describe, expect, it } from 'vitest'
import { basicMeleeAttacks } from '../../src/content/abilities/melee'
import { CombatEngine } from '../../src/game/combat/CombatEngine'

describe('CombatEngine', () => {
  it('moves an attack through startup, active, and recovery before returning to idle', () => {
    const combat = new CombatEngine(basicMeleeAttacks)

    expect(combat.requestAttack('light', 0)).toBe(true)
    expect(combat.getSnapshot(239).playerActionState).toBe('startup')
    expect(combat.getSnapshot(240).playerActionState).toBe('active')
    expect(combat.getSnapshot(420).playerActionState).toBe('recovery')
    expect(combat.getSnapshot(840).playerActionState).toBe('idle')
  })

  it('queues three light attacks and a light-to-heavy finisher inside their combo windows', () => {
    const combat = new CombatEngine(basicMeleeAttacks)

    combat.requestAttack('light', 0)
    expect(combat.requestAttack('light', 400)).toBe(true)
    expect(combat.getSnapshot(840).currentAttackId).toBe('light-two')
    expect(combat.requestAttack('light', 1220)).toBe(true)
    expect(combat.getSnapshot(1740).currentAttackId).toBe('light-three')
    expect(combat.getSnapshot(2770).playerActionState).toBe('idle')

    combat.requestAttack('light', 3000)
    expect(combat.requestAttack('heavy', 3400)).toBe(true)
    expect(combat.getSnapshot(3840).currentAttackId).toBe('heavy-finisher')
    expect(combat.getSnapshot(3840).playerActionState).toBe('startup')
  })

  it('applies damage only in the active window, in range, and once per swing', () => {
    const combat = new CombatEngine(basicMeleeAttacks, { enemyMaxHealth: 40 })

    combat.requestAttack('light', 0)
    expect(combat.tryPlayerHit(1, 0, 239)).toBeNull()
    expect(combat.tryPlayerHit(1, 1, 250)).toBeNull()
    expect(combat.tryPlayerHit(1, 0, 260)).toMatchObject({ applied: true, amount: 8, targetHealth: 32 })
    expect(combat.tryPlayerHit(1, 0, 260)).toBeNull()
    expect(combat.tryPlayerHit(3, 0, 270)).toBeNull()
    expect(combat.getSnapshot(270).enemyHealth).toBe(32)
  })

  it('uses dodge stamina, grants a brief invulnerability window, and enforces cooldown', () => {
    const combat = new CombatEngine(basicMeleeAttacks)

    expect(combat.requestDodge(0)).toBe(true)
    expect(combat.getSnapshot(0).playerStamina).toBe(75)
    expect(combat.requestDodge(300)).toBe(false)
    expect(combat.damagePlayer(20, 240).applied).toBe(false)
    expect(combat.damagePlayer(20, 250).applied).toBe(true)
    expect(combat.getSnapshot(250).playerHealth).toBe(80)
    expect(combat.requestDodge(899)).toBe(false)
    expect(combat.requestDodge(1100)).toBe(true)
  })

  it('stagger interrupts an attack and health reaching zero sets dead', () => {
    const combat = new CombatEngine(basicMeleeAttacks, { enemyMaxHealth: 8 })

    combat.requestAttack('light', 0)
    expect(combat.damagePlayer(10, 20).applied).toBe(true)
    expect(combat.getSnapshot(20).playerActionState).toBe('stagger')
    expect(combat.requestAttack('light', 30)).toBe(false)
    expect(combat.getSnapshot(459).playerActionState).toBe('stagger')
    expect(combat.getSnapshot(460).playerActionState).toBe('idle')

    combat.requestAttack('light', 500)
    expect(combat.tryPlayerHit(1, 0, 739)).toBeNull()
    expect(combat.tryPlayerHit(1, 0, 740)?.targetHealth).toBe(0)
    expect(combat.getSnapshot(740).enemyActionState).toBe('dead')
    expect(combat.requestAttack('light', 750)).toBe(false)
    expect(combat.tryPlayerHit(1, 0, 920)).toBeNull()
  })

  it('resets a defeated enemy to full health', () => {
    const combat = new CombatEngine(basicMeleeAttacks, { enemyMaxHealth: 8 })

    combat.requestAttack('heavy', 0)
    combat.tryPlayerHit(1, 0, 420)
    expect(combat.getSnapshot(420).enemyActionState).toBe('dead')

    combat.resetEnemy()
    expect(combat.getSnapshot(421)).toMatchObject({ enemyHealth: 8, enemyActionState: 'idle' })
  })
})
