import { AnimationMixer, LoopOnce, LoopRepeat, type AnimationAction, type AnimationClip, type Object3D } from 'three'
import type { CharacterAnimationState, CharacterAssetDefinition } from './characterRegistry'

const loops = new Set<CharacterAnimationState>(['idle', 'walk', 'run', 'combatIdle', 'npcIdle', 'lookAtPlayer'])

export function createClipController(
  model: Object3D,
  animations: AnimationClip[],
  mapping: CharacterAssetDefinition['animationClips'],
) {
  if (!animations.length) return null
  const clips = new Map(animations.map((clip) => [clip.name, clip]))
  const mixer = new AnimationMixer(model)
  let current: AnimationAction | null = null

  function clipFor(state: CharacterAnimationState) {
    const canIdle = state === 'npcIdle' || state === 'lookAtPlayer' || state === 'combatIdle'
    const key = mapping[state] ?? (canIdle ? mapping.idle : undefined)
    return key ? clips.get(key) : undefined
  }

  function stop() {
    if (current) mixer.stopAllAction()
    current = null
  }

  return {
    ownsPose(state: CharacterAnimationState) {
      // Restore the bind pose before a fallback procedural pose is written.
      if (clipFor(state)) return true
      stop()
      return false
    },
    update(state: CharacterAnimationState, delta: number) {
      const clip = clipFor(state)
      if (!clip) return stop()
      if (current?.getClip() !== clip) {
        const loop = loops.has(state)
        const next = mixer.clipAction(clip).reset()
        next.setLoop(loop ? LoopRepeat : LoopOnce, loop ? Infinity : 1)
        next.clampWhenFinished = !loop
        if (current) {
          current.fadeOut(0.16)
          next.fadeIn(0.16)
        }
        current = next.play()
      }
      mixer.update(delta)
    },
    dispose() {
      stop()
      mixer.uncacheRoot(model)
    },
  }
}
