import type { DamageResult } from './types'

export interface HealthState {
  current: number
  maximum: number
}

export function applyDamage(health: HealthState, amount: number): DamageResult {
  const damage = Math.max(0, Math.floor(amount))
  const applied = Math.min(health.current, damage)

  return {
    applied: applied > 0,
    amount: applied,
    targetHealth: Math.max(0, health.current - applied),
  }
}
