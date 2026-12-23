import { Vector3 } from 'three'
import { chapters, heroes, stats, difficulties, type Foe, type Save, type Hero } from './campaign'

type Pose = 'idle' | 'run' | 'jump' | 'hit' | 'cast' | 'dead' | 'attack' | 'heavy' | 'dodge'
export type Command =
  | 'strike'
  | 'heavy'
  | 'dodge'
  | 'jump'
  | 'swap'
  | 'burst'
  | 'heal'
  | 'ultimate'
  | 'lock'
  | 'use'
export type FX =
  | 'spark'
  | 'hurt'
  | 'slash'
  | 'wave'
  | 'step'
  | 'power'
  | 'heal'
  | 'win'
  | 'switch'
  | 'perfect'
  | 'level'
  | 'death'
  | 'chime'
  | 'boom'
  | 'alert'
export type Hazard = {
  kind: 'frost' | 'tide' | 'clock'
  pos: Vector3
  radius: number
  progress: number
  duration: number
  caster: Unit
}
export type Event = {
  type: FX
  pos: Vector3
  angle: number
  text: string
  hazard?: Hazard['kind']
  radius?: number
}
const point = (x = 0, z = 0) => new Vector3(x, 0, z)
const ground = (p: Vector3) => point(p.x, p.z)
const direction = (yaw: number) => point(-Math.sin(yaw), -Math.cos(yaw))
const bearing = (v: Vector3) => Math.atan2(-v.x, -v.z)
const circle = (v: Vector3, limit = 10.7) => {
  const d = Math.hypot(v.x, v.z)
  if (d > limit) {
    v.x *= limit / d
    v.z *= limit / d
  }
}
export const clamp = (v: number, high = 100) => Math.max(0, Math.min(v, high))

export class Unit {
  kind: Hero | Foe
  pos: Vector3
  yaw = 0
  hp: number
  max: number
  pose: Pose = 'idle'
  elapsed = 0
  duration = 0
  cooldown = 0
  flash = 0
  once = false
  count = 0
  enraged = false
  target = point()
  radius = 0
  constructor(kind: Hero | Foe, pos: Vector3, hp: number) {
    this.kind = kind
    this.pos = pos
    this.hp = this.max = hp
  }
  get phase() {
    return this.duration ? clamp(this.elapsed / this.duration, 1) : 0
  }
  get busy() {
    return this.duration > this.elapsed
  }
  get boss() {
    return this.kind === 'knight'
  }
  get scale() {
    return this.boss ? 1.55 : this.kind === 'wraith' ? 0.89 : 1
  }
  act(pose: Pose, duration = 0) {
    this.elapsed = 0
    this.pose = pose
    this.duration = duration
    this.once = false
  }
  tick(dt: number) {
    this.elapsed += dt
    this.cooldown -= dt
    this.flash -= dt
  }
}
export class Battle {
  save: Save
  player: Unit
  enemies: Unit[] = []
  events: Event[] = []
  hazards: Hazard[] = []
  wave = 0
  clock = 0
  delay = 0
  xp = 0
  focus = 50
  chain = 0
  chainTime = 0
  combo = 0
  comboTime = 0
  invulnerable = 0
  dodgeCd = 0
  swapCd = 0
  freeze = 0
  vertical = 0
  locked: Unit | null = null
  chest = point()
  exit = point(0, -8.3)
  clear = false
  finished = false
  buffered: Command | null = null
  bufferTime = 0
  velocity = point()
  message = ''
  noticeTime = 0
  startXP: number
  constructor(save: Save) {
    this.save = save
    this.startXP = save.xp
    this.player = new Unit(save.hero, point(0, 6), stats(save).hp)
    this.chest.set(save.stage % 2 === 0 ? -6 : 6, 0, [1, 3, -3, 0, -4][save.stage])
    this.spawn()
  }
  get chapter() {
    return chapters[this.save.stage]
  }
  get open() {
    return this.save.relics.includes(this.save.stage)
  }
  get duel() {
    return this.player.kind === 'duelist'
  }
  get prompt() {
    if (!this.open && this.player.pos.distanceTo(this.chest) < 2.35) return 'Claim relic'
    if (this.clear && this.player.pos.distanceTo(this.exit) < 2.4)
      return this.save.stage === 4 ? 'Ring the bell' : 'Enter gate'
    return ''
  }
  spawn() {
    const { stage, cycle } = this.save
    const wave = this.chapter.waves[this.wave]
    this.enemies = wave.map((foe, i) => {
      const health =
        foe === 'knight' ? [0, 0, 280, 340, 560][stage] : (foe === 'guard' ? 63 : 52) + stage * 13
      const spot = point((i - (wave.length - 1) / 2) * 4, -2.5 - (i % 2) * 2)
      if (spot.distanceTo(this.player.pos) < 4) spot.z += 7
      const e = new Unit(
        foe,
        spot,
        Math.round(health * (1 + cycle * 0.42) * (this.save.difficulty === 'story' ? 0.8 : 1)),
      )
      e.yaw = bearing(this.player.pos.clone().sub(spot))
      e.cooldown = 1.1 + i * 0.42
      this.emit('step', e)
      return e
    })
  }
  emit(type: FX, unit: Unit, text = '', pos = unit.pos) {
    this.events.push({ type, pos: pos.clone(), angle: unit.yaw, text })
  }
  notice(msg: string, duration = 2) {
    this.message = msg
    this.noticeTime = duration
  }
  syncStats(reward = false) {
    const p = this.player
    const hp = stats(this.save).hp
    p.hp = Math.min(hp, p.hp + (reward ? Math.max(0, hp - p.max) : 0))
    p.max = hp
  }
  nearest() {
    const living = this.enemies.filter((e) => e.hp > 0)
    const p = this.player.pos
    return living.sort((a, b) => p.distanceToSquared(a.pos) - p.distanceToSquared(b.pos))[0]
  }
  reward(xp: number) {
    const was = stats(this.save).level
    this.xp += xp
    this.save.xp += xp
    const s = stats(this.save)
    if (s.level > was) {
      this.syncStats(true)
      this.player.hp = clamp(this.player.hp + 18, s.hp)
      this.emit('level', this.player)
      this.notice(
        'Level ' +
          s.level +
          '   /   ' +
          (s.level === 2
            ? 'Blood Nova unlocked'
            : s.level === 3
              ? 'Mend unlocked'
              : s.level === 4
                ? 'Eclipse unlocked'
                : 'Attributes raised'),
        2.6,
      )
    }
  }
  command(key: Command, move: Vector3) {
    const p = this.player
    if (!p.hp || this.finished) return
    const s = stats(this.save)
    if (key === 'use') {
      if (this.prompt === 'Claim relic') {
        this.save.relics.push(this.save.stage)
        this.syncStats(true)
        this.emit('chime', p)
        this.focus = 100
        this.reward(25)
        this.notice(this.chapter.relic + '   /   +4 HP   •   +25 XP')
      } else if (this.prompt) this.finished = true
      else if (this.clear) this.notice('Cross the gold gate', 1.5)
      return
    }
    if (key === 'lock') {
      this.locked = this.locked ? null : (this.nearest() ?? null)
      return
    }
    if (key === 'swap' && this.swapCd <= 0 && p.pose !== 'dead') {
      p.kind = this.save.hero = this.duel ? 'hunter' : 'duelist'
      this.invulnerable = 0.38
      this.swapCd = 2.5
      this.buffered = null
      this.combo = 0
      this.emit('switch', p, heroes[this.save.hero])
      p.act('cast', 0.23)
      return
    }
    if (key === 'dodge' && this.dodgeCd <= 0 && p.pose !== 'dodge') {
      const perfect =
        this.enemies.some(
          (e) =>
            e.hp &&
            e.busy &&
            e.radius &&
            !e.once &&
            e.phase > 0.48 &&
            e.phase < 0.74 &&
            ground(p.pos).distanceTo(e.target) < e.radius,
        ) ||
        this.hazards.some(
          (h) => (1 - h.progress) * h.duration < 0.25 && ground(p.pos).distanceTo(h.pos) < h.radius,
        )
      this.velocity = move.lengthSq() ? move.clone() : direction(p.yaw).negate()
      this.invulnerable = 0.38
      this.dodgeCd = s.equipped('haste') ? 0.5 : 0.78
      this.emit(perfect ? 'perfect' : 'step', p, perfect ? 'Perfect evade' : '')
      if (perfect) {
        this.focus = clamp(this.focus + 30)
        this.freeze = 0.065
      }
      p.act('dodge', 0.32)
      this.buffered = null
      return
    }
    if (key === 'jump' && p.pos.y <= 0.001 && !p.busy) {
      this.vertical = 7.8
      p.act('jump')
      this.emit('step', p)
      return
    }
    if (p.busy || key === 'jump' || key === 'swap' || key === 'dodge') {
      if ((key === 'strike' || key === 'heavy') && p.duration - p.elapsed < 0.24) {
        this.buffered = key
        this.bufferTime = 0.28
      }
      return
    }
    if (key === 'burst' || key === 'heal' || key === 'ultimate') {
      const [cost, level] = key === 'burst' ? [32, 2] : key === 'heal' ? [48, 3] : [100, 4]
      if (s.level < level) {
        this.notice('Unlocks at level ' + level, 1)
        return
      }
      if (this.focus < cost) {
        this.notice('Build ' + cost + ' focus with strikes', 1)
        return
      }
      if (key === 'heal' && p.hp === p.max) {
        this.notice('Already at full health', 1)
        return
      }
      this.focus -= cost
      p.act('cast', key === 'ultimate' ? 0.8 : 0.46)
      this.invulnerable = p.duration
      if (key === 'heal') {
        p.hp = clamp(p.hp + Math.round(p.max * 0.45), p.max)
        this.emit('heal', p, 'Mend')
      } else {
        const big = key === 'ultimate'
        this.emit(big ? 'power' : 'wave', p, big ? 'Eclipse' : 'Blood Nova')
        for (const e of this.enemies)
          if (e.hp && e.pos.distanceTo(p.pos) < (big ? 30 : 6.2))
            this.damage(e, big ? (s.equipped('nova') ? 194 : 114) : 42, true)
      }
      return
    }
    const target = this.locked ?? this.nearest()
    if (target && target.pos.distanceTo(p.pos) < 5.4) p.yaw = bearing(target.pos.clone().sub(p.pos))
    else if (move.lengthSq()) p.yaw = bearing(move)
    this.combo = this.comboTime > 0 ? (this.combo % 3) + 1 : 1
    this.comboTime = 0.94
    const heavy = key === 'heavy'
    p.act(heavy ? 'heavy' : 'attack', (heavy ? 0.63 : 0.355) * (this.duel ? 0.82 : 1))
  }
  damage(e: Unit, base: number, special = false) {
    const s = stats(this.save)
    const amount = Math.round(
      base * s.power * (special ? 1 : (this.duel ? 0.9 : 1) * (s.equipped('claw') ? 1.22 : 1)),
    )
    e.hp = Math.max(0, e.hp - amount)
    e.flash = 0.115
    this.chainTime = 2.1
    this.chain++
    if (!special) this.focus = clamp(this.focus + (s.equipped('soul') ? 15 : 10))
    this.emit('spark', e, String(amount))
    this.freeze = 0.042
    if (!e.hp) {
      if (e.boss) this.hazards = this.hazards.filter((h) => h.caster !== e)
      e.act('dead', 0.7)
      e.radius = 0
      this.emit('death', e, e.boss ? '+125 XP' : '+35 XP')
      this.reward(e.boss ? 125 : 35)
      if (s.equipped('fang')) this.player.hp = clamp(this.player.hp + 14, this.player.max)
      if (this.locked === e) this.locked = this.nearest() ?? null
    } else if (!e.boss && (!e.radius || special)) {
      e.act('hit', 0.18)
      e.radius = 0
      e.pos.addScaledVector(ground(e.pos).sub(ground(this.player.pos)).normalize(), 0.25)
      circle(e.pos)
    }
  }
  strike() {
    const p = this.player,
      heavy = p.pose === 'heavy',
      finisher = this.combo === 3
    this.emit('slash', p, heavy ? 'heavy' : String(this.combo))
    for (const e of this.enemies) {
      if (!e.hp) continue
      const v = e.pos.clone().sub(ground(p.pos))
      if (
        v.length() > (heavy ? 3.45 : 2.85) + (e.boss ? 0.65 : 0) ||
        v.normalize().dot(direction(p.yaw)) < (heavy ? -0.17 : 0.03)
      )
        continue
      this.damage(e, (heavy ? 31 : 17) * (finisher ? 1.65 : 1) * (p.pos.y > 0.1 ? 1.18 : 1))
      if (e.hp && finisher && stats(this.save).equipped('echo')) this.damage(e, heavy ? 31 : 17)
    }
  }
  // The boss's opening slam and every third attack thereafter leave a pattern
  // behind. Snapshot positions at windup so movement can escape every hit.
  private signature(caster: Unit) {
    const add = (kind: Hazard['kind'], pos: Vector3, radius: number, delay: number) => {
      circle(pos)
      if (this.hazards.some((h) => h.pos.distanceTo(pos) < 0.65)) return
      const duration = caster.duration * 0.74 + 0.16 + delay
      this.hazards.push({ kind, pos, radius, progress: 0, duration, caster })
    }
    const { yaw, target } = caster
    const forward = direction(yaw)
    if (this.save.stage === 2) {
      // A straight retreat leads through a succession of ice spikes.
      for (let i = 0; i < 4; i++)
        add('frost', target.clone().addScaledVector(forward, 3.8 + 2.15 * i), 1.19, 0.14 * i)
      return 'Frost shards'
    }
    if (this.save.stage === 3) {
      // The wave breaks across the arena from left to right.
      const across = direction(yaw - Math.PI / 2)
      for (let i = -2; i <= 2; i++)
        add(
          'tide',
          target
            .clone()
            .addScaledVector(forward, 3.9)
            .addScaledVector(across, i * 3.1),
          1.67,
          0.11 * (i + 2),
        )
      return 'Rising tide'
    }
    if (this.save.stage === 4) {
      for (let i = 0; i < 6; i++)
        add('clock', target.clone().addScaledVector(direction(yaw - (i * Math.PI) / 3), 4.7), 1.72, 0.16 * i)
      return 'Clock strikes'
    }
    return ''
  }
  private tickHazards(dt: number) {
    if (!this.hazards.length) return
    this.hazards = this.hazards.filter((h) => {
      h.progress = clamp(h.progress + dt / h.duration, 1)
      if (h.progress < 1) return true
      this.incoming(h.caster, h)
      return false
    })
  }
  incoming(e: Unit, hazard?: Hazard) {
    const p = this.player
    const pos = hazard?.pos ?? e.target
    const radius = hazard?.radius ?? e.radius
    this.events.push({ type: 'boom', pos: pos.clone(), angle: e.yaw, text: '', hazard: hazard?.kind, radius })
    if (!p.hp || this.invulnerable > 0 || ground(p.pos).distanceTo(pos) > radius || p.pos.y > 1.06) return
    const raw = (hazard ? 11 : e.boss ? 24 : e.kind === 'guard' ? 13 : 11) + this.save.stage * 2
    const dmg = Math.round(
      raw *
        difficulties[this.save.difficulty] *
        (1 + this.save.cycle * 0.27) *
        (stats(this.save).equipped('ward') ? 0.8 : 1),
    )
    p.hp = Math.max(0, p.hp - dmg)
    p.flash = 0.22
    this.emit('hurt', p, '−' + dmg)
    this.chain = 0
    this.invulnerable = 0.68
    p.act(p.hp ? 'hit' : 'dead', p.hp ? 0.22 : 0.86)
    this.buffered = null
  }
  ai(e: Unit, dt: number) {
    e.tick(dt)
    if (!e.hp) return
    const p = this.player
    const v = ground(p.pos).sub(e.pos),
      d = v.length()
    if (e.busy) {
      if (e.radius && !e.once && e.phase >= 0.74) {
        e.once = true
        this.incoming(e)
      }
      return
    }
    e.radius = 0
    if (e.boss && !e.enraged && e.hp <= e.max * 0.5) {
      this.emit('power', e)
      e.enraged = true
      e.cooldown = 0.65
      this.notice('Phase II   /   Frenzy')
    }
    e.yaw = bearing(v)
    const ranged = e.kind === 'wraith' || (e.boss && e.count % 3 === 1)
    const reach = ranged ? 16 : e.boss ? 3.35 : 2.25
    if (d <= reach && e.cooldown <= 0) {
      e.radius = ranged ? 1.85 : e.boss ? 3.4 : 1.63
      e.target = ranged ? ground(p.pos) : e.pos.clone().addScaledVector(v.normalize(), e.boss ? 1 : 1.25)
      e.act(ranged ? 'cast' : e.boss ? 'heavy' : 'attack', (e.enraged ? 0.85 : 1.15) * (ranged ? 1.15 : 1))
      e.count++
      e.cooldown = e.duration + (e.enraged ? 0.34 : e.boss ? 0.73 : 1.14)
      const name = e.boss && e.count % 3 === 1 ? this.signature(e) : ''
      this.emit('alert', e, name)
    } else if (d > (ranged ? 6 : reach * 0.82)) {
      e.pos.addScaledVector(
        v.normalize(),
        dt * (e.enraged ? 3.6 : e.boss ? 2.6 : 1.95 + this.save.stage * 0.14),
      )
      e.pose = 'run'
    } else e.pose = 'idle'
    circle(e.pos)
  }
  step(dt: number, move: Vector3) {
    if (this.freeze > 0) {
      this.freeze -= dt
      return
    }
    const p = this.player
    p.tick(dt)
    if (!p.hp || this.finished) return
    this.clock += dt
    this.comboTime -= dt
    this.chainTime -= dt
    this.noticeTime -= dt
    this.invulnerable -= dt
    this.dodgeCd -= dt
    this.swapCd -= dt
    this.bufferTime -= dt
    if (this.chainTime <= 0) this.chain = 0
    if (this.buffered && !p.busy) {
      const input = this.buffered
      this.buffered = null
      if (this.bufferTime > 0) this.command(input, move)
    }
    this.vertical -= 20 * dt
    p.pos.y = Math.max(0, p.pos.y + this.vertical * dt)
    if (!p.pos.y) this.vertical = 0
    if (!p.busy) {
      if (move.lengthSq()) p.yaw = bearing(move)
      if (this.locked) p.yaw = bearing(this.locked.pos.clone().sub(p.pos))
      p.pose = p.pos.y ? 'jump' : move.lengthSq() ? 'run' : 'idle'
      p.pos.addScaledVector(move, dt * (this.duel ? 6.45 : 5.9))
    } else if (p.pose === 'dodge') {
      p.pos.addScaledVector(this.velocity, dt * 12)
    } else if (p.pose === 'attack' || p.pose === 'heavy') {
      if (p.phase < 0.4) p.pos.addScaledVector(direction(p.yaw), dt * 4)
      if (p.phase >= (p.pose === 'heavy' ? 0.53 : 0.4) && !p.once) {
        p.once = true
        this.strike()
      }
    }
    for (const e of this.enemies) {
      if (!p.hp) break
      this.ai(e, dt)
      if (!e.hp) continue
      for (const other of [p, ...this.enemies]) {
        if (other === e || !other.hp || (other === p && (p.pos.y > 1 || p.pose === 'dodge'))) continue
        const v = ground(other.pos).sub(e.pos)
        const gap = 0.58 * (e.scale + other.scale) - v.length()
        if (gap > 0) {
          if (!v.lengthSq()) v.x = 1
          v.normalize()
          other.pos.addScaledVector(v, gap * (other === p ? 0.38 : 0.5))
          e.pos.addScaledVector(v, -gap * 0.62)
          circle(e.pos)
          circle(other.pos)
        }
      }
    }
    circle(p.pos)
    if (p.hp) this.tickHazards(dt)
    if (!p.hp) this.hazards = []
    if (!this.clear && this.enemies.every((e) => !e.hp)) {
      this.delay += dt
      if (this.delay > 1.32) {
        this.delay = 0
        this.wave++
        if (this.wave < this.chapter.waves.length) {
          this.spawn()
          this.notice('Wave ' + (this.wave + 1), 1.1)
        } else {
          this.clear = true
          this.reward(50)
          this.emit('win', p)
          this.notice('Area clear   /   +50 XP')
        }
      }
    }
  }
}
