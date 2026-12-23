import { describe, expect, it } from 'vitest'
import { Vector3 } from 'three'
import { Battle } from '../../src/eclipse/battle'
import {
  advance,
  chapters,
  decode,
  maxLevel,
  newRun,
  nextCycle,
  stats,
  threshold,
  toggle,
  traits,
  type Save,
} from '../../src/eclipse/campaign'

function reload(save: Save) {
  const loaded = decode(JSON.stringify(save))
  expect(loaded).toEqual(save)
  return loaded!
}

// Use public movement and attack inputs at the same fixed timestep as the
// renderer. No teleportation, HP edits, forced deaths, or skipped waves.
function playChapter(game: Battle) {
  const tick = 1 / 60
  const start = game.startXP
  const expectedKills = game.chapter.waves.flat().length
  let kills = 0
  let victories = 0
  let perfects = 0
  for (let frame = 0; frame < 60 * 120 && game.player.hp && !game.finished; frame++) {
    const player = game.player
    const foe = game.nearest()
    const target = !game.open ? game.chest : game.clear ? game.exit : foe?.pos
    const move = target ? target.clone().sub(player.pos).setY(0) : new Vector3()
    const distance = move.length()
    move.normalize()
    if (game.prompt) {
      game.command('use', move)
    } else if (game.open && foe && game.freeze <= 0) {
      const warning = game.enemies.find(
        (e) => e.radius && !e.once && e.phase > 0.56 && player.pos.distanceTo(e.target) < e.radius,
      )
      if (warning && game.dodgeCd <= 0 && game.invulnerable <= 0) {
        game.command('dodge', move.clone().negate())
      } else if (!player.busy) {
        const level = stats(game.save).level
        if (level >= 4 && game.focus === 100) game.command('ultimate', move)
        else if (level >= 3 && game.focus >= 48 && player.hp < player.max / 2) game.command('heal', move)
        else if (distance < 2.45) game.command('heavy', move)
      }
    }
    game.step(tick, move)
    for (const fx of game.events) {
      if (fx.type === 'death') kills++
      if (fx.type === 'win') victories++
      if (fx.type === 'perfect') perfects++
    }
    game.events.length = 0
  }
  expect(game.finished, game.chapter.place).toBe(true)
  expect(game.player.hp).toBeGreaterThan(0)
  expect(game.open).toBe(true)
  expect(game.clear).toBe(true)
  expect(game.wave).toBe(game.chapter.waves.length)
  expect(kills).toBe(expectedKills)
  expect(victories).toBe(1)
  expect(game.xp).toBe(game.save.xp - start)
  expect(game.prompt).toBe(game.save.stage === chapters.length - 1 ? 'Ring the bell' : 'Enter gate')
  return perfects
}

describe('Eclipse campaign', () => {
  it.each([
    ['hunter', 'story'],
    ['hunter', 'standard'],
    ['hunter', 'nightmare'],
    ['duelist', 'standard'],
    ['duelist', 'story'],
    ['duelist', 'nightmare'],
  ] as const)('can win all waves as %s on %s, reopening every checkpoint', (hero, difficulty) => {
    let save = newRun(hero, difficulty)
    let evades = 0
    for (let stage = 0; stage < chapters.length; stage++) {
      expect(save.stage).toBe(stage)
      expect(save.completed).toBe(false)
      for (const skill of ['claw', 'haste', 'ward', 'fang', 'echo'] as const) {
        if (!stats(save).equipped(skill)) toggle(save, skill)
      }
      const battle = new Battle(save)
      expect(battle.open).toBe(false)
      evades += playChapter(battle)
      advance(save)
      save = reload(save)
    }
    expect(evades).toBeGreaterThan(0)
    expect(save.completed).toBe(true)
    expect(save.relics).toEqual([0, 1, 2, 3, 4])
    // 17 sentinels and wraiths, 3 bosses, 5 relics and 5 clear rewards.
    expect(save.xp).toBe(17 * 35 + 3 * 125 + 5 * 25 + 5 * 50)
    expect(stats(save).level).toBe(12)
    const plus = reload(nextCycle(save))
    expect(plus).toEqual({ ...save, cycle: 1, stage: 0, completed: false })
    expect(plus.equipped).not.toBe(save.equipped)
    expect(plus.relics).not.toBe(save.relics)
    const rematch = new Battle(plus)
    expect(rematch.open).toBe(true)
    expect(rematch.enemies[0].max).toBeGreaterThan(new Battle(newRun(hero, difficulty)).enemies[0].max)
  })

  it('does not credit unbanked XP or relics after defeat and retry', () => {
    const saved = newRun('hunter', 'nightmare')
    const battle = new Battle(reload(saved))
    const move = new Vector3()
    for (let i = 0; i < 60 * 60 && battle.player.hp; i++) {
      if (!battle.open) {
        move.copy(battle.chest).sub(battle.player.pos).normalize()
        if (battle.prompt) battle.command('use', move)
      } else move.set(0, 0, 0)
      battle.step(1 / 60, move)
    }
    expect(battle.open).toBe(true)
    expect(battle.player.pose).toBe('dead')
    expect(battle.save.xp).toBe(25)
    battle.command('swap', move)
    expect(battle.player.hp).toBe(0)
    const retry = new Battle(reload(saved))
    expect(retry.open).toBe(false)
    expect(retry.save.xp).toBe(0)
    expect(retry.player.hp).toBe(retry.player.max)
  })
})

describe('level, AP and checkpoint integrity', () => {
  it('unlocks every passive exactly at its level and enforces AP on save reload', () => {
    for (const trait of traits) {
      const save = newRun('hunter', 'story')
      save.equipped = []
      if (trait.level > 1) {
        save.xp = threshold(trait.level) - 1
        expect(toggle(save, trait.id)).toBe(false)
      }
      save.xp = threshold(trait.level)
      expect(toggle(save, trait.id)).toBe(true)
      expect(stats(reload(save)).used).toBe(trait.cost)
      expect(toggle(save, trait.id)).toBe(true)
      expect(stats(save).used).toBe(0)
    }
    const save = newRun('duelist', 'standard')
    save.xp = threshold(3)
    expect(toggle(save, 'claw')).toBe(true)
    expect(toggle(save, 'haste')).toBe(false)
    save.relics = [0, 1]
    expect(toggle(save, 'haste')).toBe(true)
    expect(stats(save).ap).toBe(4)
    save.xp = threshold(maxLevel + 1)
    expect(stats(reload(save)).level).toBe(maxLevel)
  })

  it('rejects malformed saves and strips unknown, duplicate and unaffordable entries', () => {
    const base = newRun('hunter', 'story')
    for (const data of [null, '', '{', 'null', '[]']) expect(decode(data)).toBeNull()
    for (const alteration of [
      { version: 2 },
      { xp: -1 },
      { xp: 2.5 },
      { stage: chapters.length },
      { cycle: -1 },
      { hero: 'ghost' },
      { hero: ['hunter'] },
      { difficulty: ['story'] },
      { difficulty: 'extreme' },
      { hero: 'constructor' },
      { equipped: {} },
      { relics: null },
      { completed: 'yes' },
    ])
      expect(decode(JSON.stringify({ ...base, ...alteration }))).toBeNull()
    const sanitized = decode(
      JSON.stringify({
        ...base,
        xp: threshold(3),
        completed: true,
        equipped: ['heart', 'heart', 'claw', 'haste', 'nova', 'ghost'],
        relics: [0, 0, -1, 7, '1'],
      }),
    )
    expect(sanitized).toEqual({ ...base, xp: threshold(3), equipped: ['heart', 'claw'], relics: [0] })
  })
})

describe('gate blessings', () => {
  it('banks each decision on entering a new chapter and releases it at dawn', () => {
    const save = newRun('hunter', 'story')
    const base = stats(save)
    save.vows.push('courage')
    advance(save)
    expect(stats(reload(save)).power).toBeCloseTo(base.power + 0.1)
    save.vows.push('shelter')
    advance(save)
    expect(stats(reload(save)).hp).toBe(base.hp + 18)
    expect(nextCycle(save).vows).toEqual([])
    expect(save.vows).toHaveLength(2)
  })
  it('ignores invalid or unearned blessings', () => {
    expect(
      decode(
        JSON.stringify({ ...newRun('duelist', 'standard'), stage: 1, vows: ['bad', 'shelter', 'shelter'] }),
      )?.vows,
    ).toEqual(['shelter'])
  })
})
