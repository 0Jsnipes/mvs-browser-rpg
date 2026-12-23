import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import chestUrl from './art/relic.glb?url&inline'
import { createRealm } from './realms'
import { createActor } from './actors'
import { Battle, Unit, type Event } from './battle'
import { heroes } from './campaign'
import { sound } from './music'

const tau = Math.PI * 2
const XZ = new T.Vector3(0, 1, 0)
function ring(inner: number, outer: number, color: number, opacity = 1, arc = tau) {
  const m = new T.Mesh(
    new T.RingGeometry(inner, outer, 72, 1, 0, arc),
    new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      side: T.DoubleSide,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  m.rotation.x = -Math.PI / 2
  return m
}
function release(root: T.Object3D) {
  root.removeFromParent()
  root.traverse((m) => {
    if (m instanceof T.Mesh) {
      m.geometry.dispose()
      m.material.map?.dispose()
      m.material.dispose()
    }
  })
}
function anchor(container: HTMLElement, cls: string) {
  const el = document.createElement('div')
  el.className = cls
  container.append(el)
  return el
}
const screenspace = new T.Vector3()
const viewport = new T.Vector2()
function place(element: HTMLElement, pos: T.Vector3, camera: T.Camera, y: number, clamp = false) {
  const v = screenspace.copy(pos)
  v.y += y
  v.project(camera)
  const off = v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1
  if (!clamp && off) {
    element.hidden = true
    return
  }
  element.hidden = false
  if (clamp) {
    if (v.z > 1) {
      v.x = v.x >= 0 ? -1 : 1
      v.y = -0.4
    }
    const limit = Math.min(0.82, 1 - 102 / viewport.x)
    v.x = T.MathUtils.clamp(v.x, -limit, limit)
    v.y = T.MathUtils.clamp(v.y, -0.58, 0.66)
  }
  element.style.transform =
    'translate(' +
    (((v.x + 1) * viewport.x) / 2).toFixed(1) +
    'px,' +
    (((1 - v.y) * viewport.y) / 2).toFixed(1) +
    'px) translate(-50%,-50%)'
}
function warning() {
  const root = new T.Group()
  const fill = ring(0, 1, 0xff1436, 0.24)
  const outline = ring(0.969, 1, 0xff4559)
  const pulse = ring(0.94, 1, 0xff8c60)
  root.add(fill, outline, pulse)
  return { root, pulse }
}
function gate() {
  const root = new T.Group()
  const inner = ring(0.93, 1, 0xffc875, 0.95)
  const outer = ring(1.18, 1.195, 0xffb137, 0.85)
  const aura = ring(0.03, 0.96, 0xffae2f, 0.24)
  root.add(inner, outer, aura)
  for (let i = 0; i < 12; i++) {
    const star = new T.Mesh(new T.OctahedronGeometry(0.065), new T.MeshBasicMaterial({ color: 0xffed99 }))
    star.position.set(Math.cos((tau * i) / 12) * 1.1, 0, Math.sin((tau * i) / 12) * 1.1)
    star.scale.x = 2
    star.rotation.y = (-tau * i) / 12
    root.add(star)
  }
  return root
}
const relic = new GLTFLoader()
  .loadAsync(chestUrl)
  .then((g) => g.scene)
  .catch(() => null)
type Visual = {
  actor: ReturnType<typeof createActor>
  label: HTMLElement
  mark: ReturnType<typeof warning>
  shadow: ReturnType<typeof ring>
}
export class View {
  renderer: T.WebGLRenderer
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(53, innerWidth / innerHeight, 0.06, 200)
  map: ReturnType<typeof createRealm>
  game: Battle
  layer: HTMLElement
  models = new Map<Unit, Visual>()
  labels: { el: HTMLElement; p: T.Vector3; life: number }[] = []
  flares: { mesh: ReturnType<typeof ring>; age: number; life: number; size: number; slash: boolean }[] = []
  loot = new T.Group()
  portal = gate()
  companion = new Unit('duelist', new T.Vector3(), 1)
  markers: ReturnType<typeof warning>[] = []
  speaker = ''
  beacon = ring(0.87, 0.91, 0xffdc8e)
  objective: HTMLElement
  chestLabel: HTMLElement
  yaw = 0
  pitch = 0.18
  shake = 0
  time = 0
  disposed = false
  particles = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xffcd91, blending: T.AdditiveBlending }),
    180,
  )
  motes: { p: T.Vector3; v: T.Vector3; life: number }[] = []
  constructor(renderer: T.WebGLRenderer, game: Battle, layer: HTMLElement) {
    this.renderer = renderer
    this.game = game
    this.layer = layer
    this.map = createRealm(this.scene, game.save.stage)
    this.objective = anchor(layer, 'target gate')
    this.chestLabel = anchor(layer, 'target cache')
    this.scene.add(this.portal, this.loot, this.beacon, this.particles)
    this.particles.count = 0
    this.particles.frustumCulled = false
    this.loot.position.copy(game.chest)
    this.beacon.position.copy(game.chest)
    this.beacon.position.y = 0.035
    this.portal.position.copy(game.exit)
    this.portal.position.y = 1.38
    this.portal.rotation.x = Math.PI / 2
    void relic.then((m) => {
      if (!m || this.disposed) return
      const chest = m.clone()
      chest.scale.setScalar(0.65)
      chest.traverse((o) => (o.castShadow = true))
      this.loot.add(chest)
    })
  }
  movement(x: number, z: number) {
    return new T.Vector3(x, 0, z).applyAxisAngle(XZ, this.yaw).clampLength(0, 1)
  }
  bind(u: Unit) {
    const actor = createActor(u.kind)
    const label = anchor(this.layer, 'enemy')
    label.innerHTML = '<b></b><i></i>'
    const mark = warning(),
      shadow = ring(0, 0.51, 0x140b2c, 0.36)
    shadow.material.blending = T.NormalBlending
    this.scene.add(actor.root, mark.root, shadow)
    const entry = { actor, label, mark, shadow }
    this.models.set(u, entry)
    return entry
  }
  unbind(u: Unit, entry: Visual) {
    entry.actor.dispose()
    entry.label.remove()
    release(entry.mark.root)
    release(entry.shadow)
    this.models.delete(u)
  }
  effect(ev: Event) {
    const { type, pos, angle, text } = ev
    sound(type)
    if (text && type !== 'slash' && type !== 'alert') {
      const el = anchor(this.layer, 'pop ' + type)
      el.textContent = text
      this.labels.push({ el, p: pos.clone(), life: 0.78 })
    }
    if (type === 'alert') {
      if (text) this.game.notice(text, 1.05)
      return
    }
    const slash = type === 'slash'
    const color =
      ev.hazard === 'frost'
        ? 0x70faff
        : ev.hazard === 'clock'
          ? 0xffbe3c
          : type === 'heal'
            ? 0x6affdd
            : type === 'hurt' || type === 'boom'
              ? 0xff3152
              : slash
                ? this.game.duel
                  ? 0xffad36
                  : 0xff234a
                : type === 'power'
                  ? 0xc673ff
                  : 0xffdc89
    if (type === 'spark' || type === 'hurt' || type === 'power') this.shake = type === 'spark' ? 0.065 : 0.13
    if (type === 'hurt')
      this.renderer.domElement.animate(
        [{ filter: 'sepia(1) saturate(5) hue-rotate(-40deg)' }, { filter: 'none' }],
        { duration: 200 },
      )
    if (['slash', 'wave', 'power', 'boom', 'switch', 'step', 'perfect', 'heal', 'level'].includes(type)) {
      const size = slash
        ? text === 'heavy'
          ? 3
          : 2.3
        : type === 'power'
          ? 13
          : type === 'wave'
            ? 6.2
            : type === 'boom'
              ? (ev.radius ?? 1.7)
              : 1.3
      const mesh = ring(slash ? 0.9 : 0.8, 1, color, 0.95, slash ? Math.PI * 0.96 : tau)
      mesh.position.copy(pos)
      mesh.position.y += slash ? 1 : 0.15
      if (slash) {
        mesh.rotation.order = 'YXZ'
        mesh.rotation.y = angle
        mesh.rotation.x += text === '2' ? -0.4 : 0.31
      }
      this.scene.add(mesh)
      this.flares.push({ mesh, age: 0, size, life: slash ? 0.21 : type === 'power' ? 0.72 : 0.37, slash })
    }
    if (['slash', 'step', 'chime'].includes(type)) return
    for (let i = 0; i < (type === 'power' ? 60 : 16) && this.motes.length < 180; i++) {
      const v = new T.Vector3(Math.random() - 0.5, Math.random() - 0.15, Math.random() - 0.5).multiplyScalar(
        7,
      )
      if (ev.hazard) v.y += 5
      const p = pos.clone()
      p.y += type === 'boom' ? 0.2 : 1.1
      this.motes.push({ p, v, life: Math.random() * 0.36 + 0.16 })
    }
  }
  updateFX(dt: number) {
    this.labels = this.labels.filter((f) => {
      f.life -= dt
      if (f.life <= 0) {
        f.el.remove()
        return false
      }
      place(f.el, f.p, this.camera, 1.55 + (1 - f.life) * 1.25)
      f.el.style.opacity = String(Math.min(1, f.life * 4))
      return true
    })
    this.flares = this.flares.filter((f) => {
      f.age += dt
      const fraction = f.age / f.life
      if (fraction >= 1) {
        release(f.mesh)
        return false
      }
      f.mesh.scale.setScalar(f.size * (f.slash ? 0.52 + 0.48 * fraction : Math.sqrt(fraction)))
      f.mesh.material.opacity = 1 - fraction * fraction
      if (f.slash) f.mesh.rotation.z = (fraction - 0.5) * 1.2
      return true
    })
    const m = new T.Object3D()
    this.motes = this.motes.filter((s) => (s.life -= dt) > 0)
    this.motes.forEach((s, i) => {
      s.v.y -= 9 * dt
      s.p.addScaledVector(s.v, dt)
      m.position.copy(s.p)
      m.lookAt(s.p.clone().add(s.v))
      m.scale.set(0.022, 0.022, s.life * 0.34)
      m.updateMatrix()
      this.particles.setMatrixAt(i, m.matrix)
    })
    this.particles.count = this.motes.length
    this.particles.instanceMatrix.needsUpdate = true
  }
  draw(dt: number, cinema = false) {
    const { game: g, camera: c } = this
    this.renderer.getSize(viewport)
    const aspect = viewport.x / viewport.y
    const portrait = T.MathUtils.clamp((1.15 - aspect) * 1.6, 0, 1)
    this.time += dt
    const p = g.player
    if (g.locked && g.locked.hp) {
      const diff = g.locked.pos.clone().sub(p.pos)
      const d = Math.atan2(-diff.x, -diff.z) - this.yaw
      this.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-8 * dt))
    }
    const partner = this.companion
    const pair = cinema || g.clear
    partner.kind = g.duel ? 'hunter' : 'duelist'
    if (cinema) {
      partner.pos.copy(p.pos).add(new T.Vector3(-1.12, 0, -0.12))
      partner.yaw = -0.42
    } else if (g.clear) {
      partner.pos.copy(g.exit).add(new T.Vector3(1.95, 0, 0.2))
      partner.yaw = Math.atan2(partner.pos.x - p.pos.x, partner.pos.z - p.pos.z)
    }
    const frameOther = this.speaker === heroes[partner.kind as keyof typeof heroes]
    const focus = cinema && frameOther ? partner : p
    const angle = cinema
      ? Math.PI + (frameOther ? -0.21 : 0.28) + Math.sin(this.time * 0.22) * 0.09
      : this.yaw
    c.position
      .set(
        cinema ? 0 : Math.min(0.78, aspect * 0.85),
        cinema ? 1.54 : 2.52 + p.pos.y * 0.42,
        cinema ? 2.6 : 5.3 + portrait * 0.38,
      )
      .applyAxisAngle(XZ, angle)
    // Keep the listener inside the wide frame and isolate the speaker in portrait.
    if (cinema && aspect > 1.16) {
      c.position.x += frameOther ? 0.36 : -0.36
    }
    c.position.x += focus.pos.x
    c.position.z += focus.pos.z
    this.shake *= Math.exp(-16 * dt)
    c.position.x += (Math.random() - 0.5) * this.shake
    c.rotation.set(cinema ? -0.093 : -this.pitch, angle, 0, 'YXZ')
    c.aspect = aspect
    c.fov = cinema ? 40 : 53 + 14 * portrait + Math.min(4, this.shake * 45)
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    this.map.update(this.time, p.pos)
    this.loot.visible = this.beacon.visible = !g.open
    this.portal.visible = g.clear
    this.beacon.scale.setScalar(1.03 + Math.sin(this.time * 3) * 0.09)
    this.portal.rotation.y = this.time * 0.45
    this.portal.scale.setScalar(1 + 0.04 * Math.sin(this.time * 3))
    if (g.clear) {
      this.objective.textContent =
        (g.save.stage === 4 ? 'Bell' : 'Gate') + '  ' + Math.round(p.pos.distanceTo(g.exit)) + ' m'
      place(this.objective, g.exit, c, 2.9, true)
    } else this.objective.hidden = true
    if (!g.open) {
      this.chestLabel.textContent = 'Relic  ' + Math.round(p.pos.distanceTo(g.chest)) + ' m'
      place(this.chestLabel, g.chest, c, 1.48, g.clear)
    } else this.chestLabel.hidden = true
    while (this.markers.length < g.hazards.length) {
      const marker = warning()
      this.scene.add(marker.root)
      this.markers.push(marker)
    }
    this.markers.forEach((marker, i) => {
      const hazard = g.hazards[i]
      marker.root.visible = !!hazard
      if (!hazard) return
      marker.root.position.copy(hazard.pos)
      marker.root.position.y = 0.055
      marker.root.scale.setScalar(hazard.radius)
      marker.pulse.scale.setScalar(hazard.progress)
      const color = hazard.kind === 'frost' ? 0x60deff : hazard.kind === 'tide' ? 0xff295c : 0xffbf45
      for (const mesh of marker.root.children) if (mesh instanceof T.Mesh) mesh.material.color.setHex(color)
    })
    const units = pair ? [p, partner, ...g.enemies] : [p, ...g.enemies]
    for (const [u, entry] of this.models)
      if (!units.includes(u) || entry.actor.root.name !== u.kind) this.unbind(u, entry)
    for (const u of units) {
      const { actor, label, mark, shadow } = this.models.get(u) ?? this.bind(u)
      const root = actor.root
      const body = root.children[0]
      if (body instanceof T.SkinnedMesh && body.material instanceof T.MeshStandardMaterial) {
        body.material.emissiveIntensity = 0.48 + Math.max(0, u.flash) * 11 + (u.enraged ? 0.45 : 0)
      }
      root.position.copy(u.pos)
      root.rotation.y = cinema && u === p ? 0.34 : u.yaw
      root.scale.setScalar(u.scale)
      root.visible = cinema && aspect <= 1.16 ? u === focus : u === p || u.hp !== 0 || u.phase < 1
      if (u !== p && !u.hp) root.position.y -= u.phase ** 3 * 1.8
      if (u.kind === 'wraith') root.position.y += 0.13 + 0.07 * Math.sin(this.time * 3)
      actor.pose(
        u.pose,
        u.pose === 'jump' ? Math.min(1, u.elapsed / 0.78) : u.phase,
        this.time,
        u === p ? g.combo : 1,
      )
      shadow.position.copy(u.pos)
      shadow.position.y = 0.03
      shadow.scale.setScalar(u.scale)
      shadow.visible = root.visible
      mark.root.visible = !!u.radius && !u.once && u.hp > 0
      if (mark.root.visible) {
        mark.root.position.copy(u.target)
        mark.root.position.y = 0.045
        mark.root.scale.setScalar(u.radius)
        mark.pulse.scale.setScalar(Math.min(1, u.phase / 0.74))
      }
      if (u === p || u === partner || !u.hp) {
        label.hidden = true
        continue
      }
      label.classList.toggle('locked', g.locked === u)
      label.firstElementChild!.textContent = u.boss
        ? (g.chapter.boss ?? 'Knight')
        : u.kind === 'guard'
          ? 'Sentinel'
          : 'Wraith'
      ;(label.lastElementChild as HTMLElement).style.width = (100 * u.hp) / u.max + '%'
      place(label, u.pos, c, u.scale * 2.08)
    }
    for (const ev of g.events) this.effect(ev)
    g.events.length = 0
    this.updateFX(dt)
    this.renderer.render(this.scene, c)
  }
  dispose() {
    this.disposed = true
    for (const [u, v] of this.models) this.unbind(u, v)
    this.map.dispose()
    this.loot.removeFromParent() // shared GLB geometry
    release(this.scene)
    this.particles.dispose()
    this.layer.replaceChildren()
  }
}
