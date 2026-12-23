import { readFile } from 'node:fs/promises'
import { CombatEngine } from '../../../src/game/combat/CombatEngine'
import { basicMeleeAttacks } from '../../../src/content/abilities/melee'
import { combatFrame } from '../../../src/game/core/pacing'
import { describe, expect, it, vi } from 'vitest'
import { Group, PerspectiveCamera, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { bindRig, getModelRoot, orientDalki } from '../../../src/game/characters/modelScene'
import { poseFighter } from '../../../src/game/characters/motion'
import { angleTo, forwardAt, heading, turnTo } from '../../../src/game/core/controls'
import { createFollowCamera } from '../../../src/game/core/followCamera'
import { resetOpponent } from '../../../src/game/core/resetOpponent'

describe('visible heading and combat direction', () => {
  it.each([[0, -1], [0, 1], [1, 0], [-1, 0], [-1, -1], [1, 1]])('faces (%d, %d) and hits in the same direction', (x, z) => {
    const yaw = heading(x, z)
    const forward = forwardAt(yaw)
    expect(forward.x).toBeCloseTo(x / Math.hypot(x, z))
    expect(forward.z).toBeCloseTo(z / Math.hypot(x, z))
    expect(angleTo(yaw, x, z)).toBeCloseTo(0)
    expect(Math.abs(angleTo(yaw, -x, -z))).toBeCloseTo(Math.PI)
  })

  it('takes the short turn across the ±π seam and holds still at rest', () => {
    const yaw = turnTo(Math.PI - 0.05, 0.05, 1, 1 / 60, 15)
    expect(yaw).toBeGreaterThan(Math.PI - 0.05)
    expect(turnTo(yaw, 0, 0, 1, 15)).toEqual(yaw)
  })

  it('keeps the rigid body neutral and faces the player on repeated resets', () => {
    const body = { setEnabled: vi.fn(), setTranslation: vi.fn(), setRotation: vi.fn(), setLinvel: vi.fn() }
    const visual = new Group()
    for (const player of [{ x: 0, z: 3 }, { x: 2, z: -2 }, { x: -1, z: -5 }]) {
      visual.rotation.set(0.2, 1, -1.4)
      resetOpponent(body, visual, player)
      expect(body.setRotation).toHaveBeenLastCalledWith({ x: 0, y: 0, z: 0, w: 1 }, true)
      const direction = new Vector3(0, 0, -1).applyQuaternion(visual.quaternion)
      expect(direction.dot(new Vector3(player.x, 0, player.z + 2).normalize())).toBeCloseTo(1)
    }
  })

  it('binds duplicate GLB joints and swings each fist into the actual forward arc', async () => {
    const bytes = await readFile('public/assets/characters.glb')
    const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
    for (const kind of ['quinn', 'cadet', 'vampire']) {
      const model = getModelRoot(scene, 'model_' + kind)!
      expect(getModelRoot(model, kind + 'nose')!.position.z).toBeLessThan(0)
      const rig = bindRig(model, kind)
      expect(rig.leftArm).toBeTruthy()
      expect(rig.rightArm).toBeTruthy()
      if (kind !== 'quinn') expect(rig.chest).toBeTruthy()
      const root = new Group()
      root.add(model)
      for (const attack of ['light-one', 'light-two', 'light-three', 'heavy-swing', 'heavy-finisher']) {
        poseFighter(root, rig, { moving: false, phase: 'startup', attack }, 0, 0.12)
        poseFighter(root, rig, { moving: false, phase: 'active', attack }, 240, 0.05)
        const arm = attack === 'light-two' ? rig.leftArm! : rig.rightArm!
        const fist = new Vector3(0, -0.77, -0.07).applyQuaternion(arm.quaternion)
        expect(fist.z).toBeLessThan(-0.55)
      }
      rig.chest?.dispose()
    }
  })

  it('reorients the separately imported +Z model exactly once', () => {
    const model = new Group()
    orientDalki(model)
    const direction = model.getWorldDirection(new Vector3())
    expect(direction.z).toBeCloseTo(-1)
  })

  it('keeps the camera inside the bus even when starting outside the room', () => {
    const camera = new PerspectiveCamera()
    const follow = createFollowCamera()
    camera.position.set(0, 5, 10)
    for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      follow(camera, { x: 4.95, y: 0.84, z: 7.2 }, yaw, 0.18, 'bus', 0.2)
      expect(Math.abs(camera.position.x)).toBeLessThan(5.48)
      expect(Math.abs(camera.position.z)).toBeLessThan(7.68)
      expect(camera.position.y).toBeGreaterThan(1.9)
    }
  })
})

describe('combat under render stalls', () => {
  it('exposes the active strike frame even during severe frame drops', () => {
    const combat = new CombatEngine(basicMeleeAttacks)
    combat.requestAttack('light', 0)
    let now = 0
    for (const seconds of [0.016, 0.86, 1.4, 0.35, 0.9]) {
      const { delta, velocityScale } = combatFrame(seconds)
      expect(Math.min(seconds, 0.5) * velocityScale).toBeCloseTo(delta)
      now += delta * 1000
      combat.tryPlayerHit(1.75, 0, now)
    }
    expect(combat.getSnapshot(now).enemyHealth).toBe(112)
  })
})
