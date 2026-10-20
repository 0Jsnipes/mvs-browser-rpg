import { describe, expect, it } from 'vitest'
import { basicMeleeAttacks } from '../../src/content/abilities/melee'
import { CombatEngine } from '../../src/game/combat/CombatEngine'

describe('CombatEngine', () => {
  it('moves an attack through startup, active, and recovery before returning to idle', () => {
    const combat = new CombatEngine(basicMeleeAttacks)

    expect(combat.requestAttack('light', 0)).toBe(true)
    expect(combat.getSnapshot(99).playerActionState).toBe('startup')
    expect(combat.getSnapshot(120).playerActionState).toBe('active')
    expect(combat.getSnapshot(270).playerActionState).toBe('recovery')
    expect(combat.getSnapshot(560).playerActionState).toBe('idle')
  })

  it('queues three light attacks and a light-to-heavy finisher inside their combo windows', () => {
    const combat = new CombatEngine(basicMeleeAttacks)

    combat.requestAttack('light', 0)
    expect(combat.requestAttack('light', 300)).toBe(true)
    expect(combat.getSnapshot(560).currentAttackId).toBe('light-two')
    expect(combat.requestAttack('light', 850)).toBe(true)
    expect(combat.getSnapshot(1160).currentAttackId).toBe('light-three')
    expect(combat.getSnapshot(1900).playerActionState).toBe('idle')

    combat.requestAttack('light', 2000)
    expect(combat.requestAttack('heavy', 2300)).toBe(true)
    expect(combat.getSnapshot(2560).currentAttackId).toBe('heavy-finisher')
    expect(combat.getSnapshot(2560).playerActionState).toBe('startup')
  })

  it('applies damage only in the active window, in range, and once per swing', () => {
    const combat = new CombatEngine(basicMeleeAttacks, { enemyMaxHealth: 40 })

    combat.requestAttack('light', 0)
    expect(combat.tryPlayerHit(1, 0, 100)).toBeNull()
    expect(combat.tryPlayerHit(1, 1, 130)).toBeNull()
    expect(combat.tryPlayerHit(1, 0, 140)).toMatchObject({ applied: true, amount: 8, targetHealth: 32 })
    expect(combat.tryPlayerHit(1, 0, 140)).toBeNull()
    expect(combat.tryPlayerHit(3, 0, 150)).toBeNull()
    expect(combat.getSnapshot(150).enemyHealth).toBe(32)
  })

  it('uses dodge stamina, grants a brief invulnerability window, and enforces cooldown', () => {
    const combat = new CombatEngine(basicMeleeAttacks)

    expect(combat.requestDodge(0)).toBe(true)
    expect(combat.getSnapshot(0).playerStamina).toBe(75)
    expect(combat.requestDodge(300)).toBe(false)
    expect(combat.damagePlayer(20, 100).applied).toBe(false)
    expect(combat.damagePlayer(20, 240).applied).toBe(true)
    expect(combat.getSnapshot(240).playerHealth).toBe(80)
    expect(combat.requestDodge(899)).toBe(false)
    expect(combat.requestDodge(900)).toBe(true)
  })

  it('stagger interrupts an attack and health reaching zero sets dead', () => {
    const combat = new CombatEngine(basicMeleeAttacks, { enemyMaxHealth: 8 })

    combat.requestAttack('light', 0)
    expect(combat.damagePlayer(10, 20).applied).toBe(true)
    expect(combat.getSnapshot(20).playerActionState).toBe('stagger')
    expect(combat.requestAttack('light', 30)).toBe(false)
    expect(combat.getSnapshot(400).playerActionState).toBe('idle')

    combat.requestAttack('light', 500)
    expect(combat.tryPlayerHit(1, 0, 620)?.targetHealth).toBe(0)
    expect(combat.getSnapshot(620).enemyActionState).toBe('dead')
    expect(combat.requestAttack('light', 650)).toBe(false)
    expect(combat.tryPlayerHit(1, 0, 770)).toBeNull()
  })

  it('resets a defeated enemy to full health', () => {
    const combat = new CombatEngine(basicMeleeAttacks, { enemyMaxHealth: 8 })

    combat.requestAttack('heavy', 0)
    combat.tryPlayerHit(1, 0, 260)
    expect(combat.getSnapshot(260).enemyActionState).toBe('dead')

    combat.resetEnemy()
    expect(combat.getSnapshot(261)).toMatchObject({ enemyHealth: 8, enemyActionState: 'idle' })
  })
})
