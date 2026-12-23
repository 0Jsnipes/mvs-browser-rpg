import { describe, expect, it } from 'vitest'
import { Vector3 } from 'three'
import { Battle, Unit } from '../../src/eclipse/battle'
import { newRun, stats, threshold, toggle } from '../../src/eclipse/campaign'

const rest = new Vector3()

function advanceFrames(game: Battle, count: number, movement = rest) {
  for (let i = 0; i < count; i++) game.step(1 / 60, movement)
}

function fight(level = 1) {
  return new Battle({ ...newRun('hunter', 'standard'), xp: threshold(level) })
}

describe('real-time combat', () => {
  it.each([
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [0.6, -0.8],
  ])('faces the attack direction (%d, %d) and misses the target behind', (x, z) => {
    const g = fight()
    g.player.pos.set(0, 0, 0)
    const front = g.enemies[0]
    front.pos.set(x * 2, 0, z * 2)
    const rear = new Unit('guard', front.pos.clone().negate(), front.max)
    g.enemies.push(rear)
    g.command('lock', rest)
    expect(g.locked).toBe(front)
    g.command('strike', rest)
    expect(-Math.sin(g.player.yaw)).toBeCloseTo(x)
    expect(-Math.cos(g.player.yaw)).toBeCloseTo(z)
    advanceFrames(g, 18)
    expect(front.hp).toBeLessThan(front.max)
    expect(rear.hp).toBe(rear.max)
    expect(g.focus).toBe(60)
  })

  it('buffers input late in a strike, makes the third blow stronger, then resets the combo', () => {
    const g = fight()
    g.enemies[0].pos.set(0, 0, 4)
    g.command('strike', rest)
    g.command('heavy', rest)
    expect(g.buffered).toBeNull()
    advanceFrames(g, 13)
    g.command('strike', rest)
    expect(g.buffered).toBe('strike')
    advanceFrames(g, 25)
    expect(g.combo).toBe(2)
    g.command('strike', rest)
    advanceFrames(g, 25)
    const hits = g.events.filter((e) => e.type === 'spark').map((e) => Number(e.text))
    expect(hits).toHaveLength(3)
    expect(hits[2]).toBeGreaterThan(hits[1])
    advanceFrames(g, 60)
    g.command('heavy', rest)
    expect(g.combo).toBe(1)
  })

  it('locks onto a living enemy after a knockout and swaps heroes only after recovery', () => {
    const g = fight()
    g.enemies[0].pos.set(0, 0, 4)
    g.enemies[0].hp = 1
    const second = new Unit('guard', new Vector3(0, 0, -5), 100)
    g.enemies.push(second)
    g.command('lock', rest)
    g.command('heavy', rest)
    advanceFrames(g, 30)
    expect(g.locked).toBe(second)
    g.command('swap', rest)
    g.command('swap', rest)
    expect(g.player.kind).toBe('duelist')
    expect(g.save.hero).toBe(g.player.kind)
    advanceFrames(g, 160)
    g.command('swap', rest)
    expect(g.player.kind).toBe('hunter')
  })

  it('uses a timed jump to clear an incoming blow, then lands and respects the arena rim', () => {
    const g = fight()
    const enemy = g.enemies[0]
    enemy.pos.set(0, 0, 4.2)
    enemy.cooldown = 0
    advanceFrames(g, 30)
    expect(enemy.radius).toBeGreaterThan(0)
    g.command('jump', rest)
    advanceFrames(g, 25)
    expect(g.events.some((e) => e.type === 'boom')).toBe(true)
    expect(g.player.pos.y).toBeGreaterThan(1)
    expect(g.player.hp).toBe(g.player.max)
    const outward = new Vector3(0, 0, 1)
    advanceFrames(g, 50, outward)
    expect(g.player.pos.y).toBe(0)
    g.command('dodge', outward)
    advanceFrames(g, 28, outward)
    expect(g.player.pos.length()).toBeCloseTo(10.7)
  })

  it('transitions a wounded boss to its faster phase only once', () => {
    const g = fight()
    const boss = new Unit('knight', g.player.pos.clone().add(new Vector3(0, 0, -3)), 560)
    g.enemies = [boss]
    boss.hp = boss.max / 2
    advanceFrames(g, 44)
    expect(boss.enraged).toBe(true)
    expect(boss.pose).toBe('heavy')
    expect(boss.duration).toBeLessThan(1)
    advanceFrames(g, 100)
    expect(g.events.filter((e) => e.type === 'power')).toHaveLength(1)
    expect(g.player.hp).toBeLessThan(g.player.max)
  })
})

describe('abilities and loot', () => {
  it('cannot heal by repeatedly toggling Iron heart', () => {
    const g = fight()
    g.player.hp = 1
    for (let i = 0; i < 4; i++) {
      expect(toggle(g.save, 'heart')).toBe(true)
      g.syncStats()
      expect(g.player.hp).toBe(1)
      expect(g.player.max).toBe(stats(g.save).hp)
    }
  })

  it('permits one relic reward and keeps the gate sealed until all waves are clear', () => {
    const g = fight()
    const hp = g.player.hp
    g.player.pos.copy(g.chest)
    g.command('use', rest)
    g.command('use', rest)
    expect(g.save.relics).toEqual([0])
    expect(g.player.hp).toBe(hp + 4)
    expect(g.save.xp).toBe(25)
    expect(g.focus).toBe(100)
    g.player.pos.copy(g.exit)
    g.command('use', rest)
    expect(g.finished).toBe(false)
  })

  it('gates spells by level, health and focus and keeps short-range Nova local', () => {
    const g = fight()
    g.command('burst', rest)
    expect(g.focus).toBe(50)
    g.reward(threshold(2))
    const close = new Unit('guard', new Vector3(0, 0, 4), 70)
    close.cooldown = 10 // Isolate spell effects from enemy interruptions.
    const far = g.enemies[0]
    g.enemies.push(close)
    g.command('burst', rest)
    expect(g.focus).toBe(18)
    expect(close.hp).toBeLessThan(close.max)
    expect(far.hp).toBe(far.max)
    advanceFrames(g, 36)
    g.reward(threshold(3) - g.save.xp)
    g.focus = 100
    g.command('heal', rest)
    expect(g.focus).toBe(100)
    g.player.hp -= 40
    g.command('heal', rest)
    expect(g.player.hp).toBe(g.player.max)
    expect(g.focus).toBe(52)
    advanceFrames(g, 33)
    g.reward(threshold(4) - g.save.xp)
    g.command('ultimate', rest)
    expect(g.focus).toBe(52)
    g.focus = 100
    g.command('ultimate', rest)
    expect(g.focus).toBe(0)
    expect(g.enemies.every((e) => e.hp === 0)).toBe(true)
  })
})

describe('telegraphed boss signatures', () => {
  function bossBattle(stage: number) {
    const game = new Battle({ ...newRun('hunter', 'standard'), stage, xp: threshold(5) })
    game.player.pos.set(0, 0, 2.5)
    game.enemies = [new Unit('knight', new Vector3(), 100)]
    game.step(1 / 60, rest)
    return game
  }

  it.each([
    [2, 'frost', 'Frost shards', 4],
    [3, 'tide', 'Rising tide', 5],
    [4, 'clock', 'Clock strikes', 6],
  ] as const)(
    'previews a fixed pattern and resolves every impact once in stage %i',
    (stage, kind, name, count) => {
      const g = bossBattle(stage)
      const marks = g.hazards.map((h) => h.pos.clone())
      expect(marks).toHaveLength(count)
      expect(g.events.filter((e) => e.type === 'alert' && e.text === name)).toHaveLength(1)
      advanceFrames(g, 26, new Vector3(1, 0, 0))
      expect(g.hazards.map((h) => h.pos)).toEqual(marks)
      for (const marker of g.hazards) {
        expect(marker.kind).toBe(kind)
        expect(marker.radius).toBeGreaterThan(0)
        expect(marker.progress).toBeGreaterThan(0)
        expect(marker.progress).toBeLessThan(1)
      }
      expect(g.player.hp).toBe(g.player.max)
      advanceFrames(g, 90)
      const hits = g.events.filter((e) => e.type === 'boom' && e.hazard === kind)
      expect(hits.map((e) => e.pos)).toEqual(marks)
      expect(g.hazards).toHaveLength(0)
    },
  )

  it('catches a straight retreat after the initial slam and rewards a late dodge', () => {
    const walk = bossBattle(2)
    const dodge = bossBattle(2)
    for (const g of [walk, dodge]) {
      advanceFrames(g, 24, new Vector3(0, 0, 1))
      advanceFrames(g, 28)
      expect(g.enemies[0].once).toBe(true)
      expect(g.player.hp).toBe(g.player.max)
    }
    dodge.command('dodge', new Vector3(1, 0, 0))
    expect(dodge.events.some((e) => e.type === 'perfect')).toBe(true)
    advanceFrames(walk, 32)
    advanceFrames(dodge, 32)
    expect(walk.player.hp).toBeLessThan(walk.player.max)
    expect(dodge.player.hp).toBe(dodge.player.max)
  })

  it('cancels pending strikes immediately on boss death', () => {
    const g = bossBattle(4)
    expect(g.hazards).toHaveLength(6)
    g.focus = 100
    g.command('ultimate', rest)
    expect(g.enemies[0].hp).toBe(0)
    expect(g.hazards).toHaveLength(0)
    advanceFrames(g, 120)
    expect(g.events.some((e) => e.hazard)).toBe(false)
  })
})
