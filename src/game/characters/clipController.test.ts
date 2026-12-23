import { describe, expect, it } from 'vitest'
import { AnimationClip, Group, NumberKeyframeTrack } from 'three'
import { createClipController } from './clipController'
import { bindRig } from './modelScene'
import { poseFighter } from './motion'

describe('authored clips and procedural fallback', () => {
  it('keeps a mapped pose intact and releases it before an unmapped attack', () => {
    const root = new Group()
    const arm = new Group()
    arm.name = 'arm_R'
    root.add(arm)
    const reach = new AnimationClip('reach', 1, [new NumberKeyframeTrack('arm_R.rotation[x]', [0, 1], [0, 1])])
    const clips = createClipController(root, [reach], { light1Active: 'reach' })!
    const rig = bindRig(root, 'cadet', () => clips.ownsPose('light1Active'))
    clips.update('light1Active', 0.5)
    expect(arm.rotation.x).toBeCloseTo(0.5)
    poseFighter(new Group(), rig, { phase: 'active', moving: false, attack: 'light-one' }, 0, 0.15)
    expect(arm.rotation.x).toBeCloseTo(0.5)
    expect(clips.ownsPose('heavyActive')).toBe(false)
    expect(arm.rotation.x).toBeCloseTo(0)
    clips.dispose()
  })

  it('leaves locomotion and combat procedural if only an idle clip exists', () => {
    const clips = createClipController(new Group(), [new AnimationClip('rest', 1, [])], { idle: 'rest' })!
    expect(clips.ownsPose('npcIdle')).toBe(true)
    expect(clips.ownsPose('walk')).toBe(false)
    expect(clips.ownsPose('heavyActive')).toBe(false)
    clips.dispose()
    expect(createClipController(new Group(), [], {})).toBeNull()
  })
})
