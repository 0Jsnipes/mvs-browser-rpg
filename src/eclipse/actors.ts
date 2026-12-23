import * as T from 'three'
import { buildFigure } from './models/figures'
import type { Form } from './models/loft'
import hunter from './models/hunter.webp?inline'
import duelist from './models/duelist.webp?inline'
import knight from './models/knight.webp?inline'

export type ActorKind = Form
export type ActorState = 'idle' | 'run' | 'attack' | 'heavy' | 'dodge' | 'hit' | 'dead' | 'cast' | 'jump'
const maps = { hunter, duelist, knight }
const cache = new Map<Form, ReturnType<typeof buildFigure> & { texture: T.Texture; count: number }>()

function acquire(kind: Form) {
  let model = cache.get(kind)
  if (!model) {
    const figure = buildFigure(kind)
    const texture = new T.TextureLoader().load(maps[figure.plate])
    texture.colorSpace = T.SRGBColorSpace
    texture.anisotropy = 4
    model = { ...figure, texture, count: 0 }
    cache.set(kind, model)
  }
  model.count++
  return model
}

const ease = (a: number, b: number, t: number) => T.MathUtils.smoothstep(t, a, b)
export function createActor(kind: ActorKind) {
  const root = new T.Group()
  root.name = kind
  const model = acquire(kind)
  const armor = model.plate === 'knight'
  const cloth = kind === 'duelist'
  const color = kind === 'wraith' ? 0x91baff : kind === 'guard' ? 0xff8065 : 0xffffff
  const material = new T.MeshStandardMaterial({
    color,
    map: model.texture,
    roughness: armor ? 0.48 : 0.84,
    metalness: armor ? 0.18 : 0.02,
    emissive: color,
    emissiveMap: model.texture,
    emissiveIntensity: 0.48,
  })
  const parts = new T.SkinnedMesh(model.geometry, material)
  const pelvis = model.bones[0].clone()
  const bones: T.Bone[] = []
  // Bind in authored order. The skeleton is instanced per actor, the mesh and
  // its UV atlas are shared across all live actors with the same appearance.
  const byName: Record<string, T.Bone> = {}
  pelvis.traverse((node) => {
    byName[node.name] = node as T.Bone
  })
  for (const source of model.bones) bones.push(byName[source.name])
  const rig = new T.Skeleton(bones)
  parts.add(pelvis)
  parts.bind(rig)
  parts.castShadow = true
  parts.receiveShadow = true
  parts.frustumCulled = false
  root.add(parts)
  const rest = pelvis.position.clone()
  const { Chest, Head, Braid } = byName
  const limbs = [-1, 1].map((s) => ({
    s,
    arm: byName['Arm' + s],
    elbow: byName['Elbow' + s],
    hand: byName['Hand' + s],
    thigh: byName['Thigh' + s],
    shin: byName['Shin' + s],
    foot: byName['Foot' + s],
    sash: byName['Sash' + s],
  }))

  const probe = new T.Vector3()
  const footHeight = armor ? 0.186 : cloth ? 0.216 : 0.156
  function pose(state: ActorState, phase: number, time: number, combo = 1) {
    // The longer enemy telegraph resolves at 74% of the encounter timer.
    const contact = state === 'heavy' ? 0.53 : state === 'cast' ? 0.5 : 0.4
    const p = T.MathUtils.clamp(phase, 0, 1)
    const t =
      armor && ['heavy', 'attack', 'cast'].includes(state)
        ? p < 0.74
          ? (p * contact) / 0.74
          : contact + ((p - 0.74) * (1 - contact)) / 0.26
        : p
    const direction = combo === 2 ? -1 : 1
    const run = state === 'run' ? 1 : 0
    const step = time * (armor ? 9.4 : 11.8)
    const swing = Math.sin(step) * run
    const breath = Math.sin(time * 2.65),
      slow = Math.sin(time * 1.85)
    const dead = state === 'dead' ? ease(0, 0.84, t) : 0
    const hit = state === 'hit' ? Math.sin(Math.PI * t) : 0
    const hop = state === 'jump' ? Math.sin(Math.PI * t) : 0
    const roll = state === 'dodge' ? Math.sin(Math.PI * t) : 0
    const spell = state === 'cast' ? Math.sin(Math.PI * t) : 0
    const light = state === 'attack' ? 1 : 0,
      heavy = state === 'heavy' ? 1 : 0
    const punch = light * ease(0.19, 0.4, t) * (1 - ease(0.54, 0.97, t))
    const wind = light * Math.sin(Math.PI * Math.min(1, t / 0.36)) * 0.84
    const lift = heavy * ease(0, 0.34, t) * (1 - ease(0.37, 0.6, t))
    const smash = heavy * ease(0.35, 0.58, t) * (1 - ease(0.64, 1, t))
    const dip = 0.16 * smash + 0.04 * wind + 0.08 * lift + 0.29 * roll + 0.08 * hit
    const yaw =
      0.06 + direction * (-0.38 * wind + (combo === 3 ? 0.53 : 0.26) * punch) - 0.25 * smash + 0.17 * swing
    const lean =
      -0.045 - 0.22 * run - 0.1 * hop - 0.64 * roll - 0.18 * punch + 0.15 * lift - 0.56 * smash + 0.39 * hit
    pelvis.position.set(
      0,
      rest.y -
        0.018 +
        0.005 * breath +
        (0.029 * Math.abs(swing) - 0.031) * run -
        dip -
        (rest.y - 0.15) * dead,
      -0.12 * punch - 0.16 * smash + 0.08 * hit,
    )
    pelvis.rotation.set(dead * 1.53, yaw * 0.36, 0.34 * dead + 0.08 * hit)
    Chest.rotation.set(lean + 0.018 * breath, yaw, 0.05 * swing - 0.05 * punch + 0.15 * spell, 'YXZ')
    Head.rotation.set(
      -0.64 * lean + 0.04 * slow + 0.12 * hit,
      -0.78 * yaw + 0.04 * slow,
      -0.06 * slow - 0.08 * dead,
    )
    if (Braid)
      Braid.rotation.set(-0.15 - 0.12 * run - 0.14 * roll + 0.06 * slow, 0, 0.095 * swing + 0.05 * breath)
    let floor = 0
    for (const { s, arm, elbow, hand, thigh, shin, foot, sash } of limbs) {
      const lead = s === -direction
      const stride = s * swing
      const bend = Math.max(0, Math.cos(step) * s) * run
      const forward = lead ? punch : 0
      const jumpKnee = hop * (lead ? 1.07 : 0.32)
      const hip =
        0.105 -
        0.14 * s +
        0.7 * stride +
        0.54 * bend +
        0.31 * roll +
        0.38 * smash +
        0.15 * hit +
        jumpKnee +
        0.29 * forward +
        0.13 * lift
      const knee =
        -0.16 -
        0.95 * bend -
        0.21 * run -
        0.86 * roll -
        0.68 * hop -
        0.64 * smash -
        0.27 * lift -
        0.33 * hit -
        0.28 * forward
      thigh.rotation.set(hip * (1 - dead), -0.065 * s, 0.073 * s + 0.025 * run * s)
      shin.rotation.x = knee * (1 - dead)
      foot.rotation.x = -(hip + knee) * (1 - dead) - 0.18 * bend - 0.32 * hop
      probe
        .set(0, -footHeight, 0)
        .applyQuaternion(foot.quaternion)
        .add(foot.position)
        .applyQuaternion(shin.quaternion)
        .add(shin.position)
        .applyQuaternion(thigh.quaternion)
        .add(thigh.position)
      floor = Math.max(floor, -probe.y)
      const guard = lead ? 0 : 1
      const close = cloth ? 0.45 : armor ? 0.27 : 0.34
      const pitch =
        -0.14 +
        0.028 * breath -
        0.67 * stride -
        0.23 * run +
        0.8 * guard * spell +
        1.28 * spell * (1 - guard) +
        1.79 * forward -
        0.58 * (lead ? wind : punch) +
        2.55 * lift +
        1.11 * smash +
        0.54 * hop +
        0.78 * roll +
        0.4 * hit
      arm.rotation.set(
        pitch * (1 - dead),
        s * (0.22 * run + 0.09 * breath + 0.49 * spell + 0.12 * forward),
        s *
          (close -
            0.032 * slow -
            0.16 * run -
            0.18 * lift -
            0.38 * hit -
            0.37 * hop -
            0.66 * spell -
            0.13 * roll -
            0.85 * dead +
            0.09 * forward),
        'YXZ',
      )
      elbow.rotation.set(
        0.33 +
          0.78 * run +
          0.7 * wind +
          0.37 * lift +
          0.5 * roll +
          0.39 * hit -
          0.28 * forward +
          0.4 * guard * punch,
        0,
        -s * 0.06,
      )
      hand.rotation.set(0.055 * breath, -0.11 * s, 0.08 * s)
      sash.rotation.set(
        -0.14 - 0.58 * run - 0.24 * hop - 0.08 * stride - 0.07 * slow - 0.35 * roll - 0.18 * smash,
        s * (0.07 + 0.08 * slow),
        s * (0.04 * breath + 0.1 * hop) - 0.09 * swing,
      )
    }
    // Keep the supporting boot grounded during the stance and strike frames.
    if (!run && !hop && !dead && !roll) pelvis.position.y = floor
  }
  pose('idle', 0, 0)
  let disposed = false
  function dispose() {
    if (disposed) return
    disposed = true
    root.removeFromParent()
    rig.dispose()
    material.dispose()
    if (--model.count === 0) {
      cache.delete(kind)
      model.geometry.dispose()
      model.texture.dispose()
    }
  }
  return { root, pose, dispose }
}
