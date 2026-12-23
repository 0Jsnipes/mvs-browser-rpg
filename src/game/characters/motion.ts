import { Color, type Group, type Object3D } from 'three'
import type { ActionState } from '../combat/types'
import { GAMEPLAY_PACING } from '../core/pacing'
import type { CharacterRig } from './modelScene'

type Pose = ActionState | 'windup'
interface Motion {
  phase: Pose
  attack?: string | null
  moving: boolean
  dodging?: boolean
  airborne?: boolean
  hit?: boolean
  opponent?: boolean
}

const flashColor = new Color('#fff3cb')
const flashEmission = new Color('#ea6c27')

function swing(pivot: Object3D | null, target: number, alpha: number) {
  if (pivot) pivot.rotation.x += (target - pivot.rotation.x) * alpha
}

export function poseFighter(
  visual: Group,
  rig: CharacterRig | null,
  { phase, attack, moving, dodging, airborne, hit, opponent }: Motion,
  now: number,
  delta: number,
) {
  const chest = rig?.chest
  if (chest) {
    chest.material.color.copy(hit ? flashColor : chest.color)
    chest.material.emissive.copy(hit ? flashEmission : chest.emissive)
    chest.material.emissiveIntensity = hit ? 0.85 : chest.intensity
  }
  if (rig?.ownsPose()) {
    // Let the animation mixer own the entire pose. Keep gameplay yaw
    // and the material hit flash independent of the current clip.
    visual.rotation.x = visual.rotation.z = 0
    visual.position.y = opponent ? -0.76 : -0.85
    visual.scale.setScalar(1)
    return
  }
  const active = phase === 'active'
  const heavy = attack?.startsWith('heavy') ?? false
  const down = phase === 'dead'
  const anticipating = phase === 'startup' || phase === 'windup'
  const attacking = active || anticipating || phase === 'recovery'
  const walking = moving && !dodging && !airborne && !down
  const beat = now * (opponent ? 0.007 : 0.0105)
  const stride = walking ? Math.sin(beat) * 0.44 : 0
  const bob = walking ? 0.035 * Math.sin(beat) ** 2 : 0
  const breathe = phase === 'idle' && !moving ? Math.sin(now * 0.003) * 0.005 : 0
  const blend = 1 - Math.exp(-(active ? 40 : GAMEPLAY_PACING.armFollowSpeed) * delta)

  // Rotate around character-local axes after yaw so leaning into a strike
  // carries the actor toward the target, even when facing sideways.
  visual.rotation.order = 'YXZ'
  const lean = down ? 0 : hit ? 0.14 : active ? (heavy ? -0.26 : -0.17)
    : anticipating ? 0.09 : dodging ? -0.32 : walking ? -0.065 : 0
  visual.rotation.x += (lean - visual.rotation.x) * blend
  const roll = down ? -1.43 : dodging ? 0.32 : stride * 0.045
  visual.rotation.z += (roll - visual.rotation.z) * blend
  visual.position.y = (opponent ? -0.76 : -0.85) + bob + (down ? 0.15 : 0)
  visual.scale.set(1, 1 + breathe - (hit ? 0.035 : dodging ? 0.1 : 0), 1)
  if (!rig) return

  // The shoulder-to-hand bind vector points down. Positive X swings it
  // forward (-Z), matching the combat arc on every frame of a strike.
  const reach = anticipating ? (heavy ? -0.8 : -0.44) : active ? 1.43 : 0.32
  const both = heavy || attack === 'light-three'
  const left = attack === 'light-two'
  const guard = phase === 'stagger' ? 0.78 : dodging || airborne ? -0.34 : 0
  swing(rig.leftArm, attacking ? (left || both ? reach : 0.43) : guard - stride * 0.56, blend)
  swing(rig.rightArm, attacking ? (left ? 0.43 : reach) : guard + stride * 0.56, blend)
  swing(rig.leftLeg, airborne ? 0.64 : stride, blend)
  swing(rig.rightLeg, airborne ? -0.33 : -stride, blend)
}

export function animateImpact(effect: Group | null, remainingMs: number, yaw: number) {
  if (!effect) return
  effect.visible = remainingMs > 45
  if (effect.visible) {
    const t = Math.max(0, 1 - remainingMs / 260)
    effect.rotation.set(0, yaw, t * 0.6)
    const radius = 0.2 + t * 0.9
    effect.scale.setScalar(radius)
    effect.children[0].scale.setScalar(1 + t)
    for (let i = 1; i < effect.children.length; i++) effect.children[i].scale.y = 1 - t * 0.56
  }
}
