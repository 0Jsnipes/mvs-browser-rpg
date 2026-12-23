import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SkinnedMesh, Texture, TextureLoader, Vector3 } from 'three'
import { createActor, type ActorKind } from '../actors'

const forms: ActorKind[] = ['hunter', 'duelist', 'knight', 'guard', 'wraith']

describe('Eclipse character rigs', () => {
  beforeEach(() => {
    vi.spyOn(TextureLoader.prototype, 'load').mockImplementation(() => new Texture())
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each(forms)('keeps %s grounded and punches down the local −Z combat axis', (form) => {
    const actor = createActor(form)
    const body = actor.root.children[0] as SkinnedMesh
    actor.root.updateMatrixWorld(true)
    body.computeBoundingBox()
    expect(body.boundingBox!.min.y).toBeCloseTo(0, 1)
    // The guard uses the knight frame without its crown.
    expect(body.boundingBox!.max.y).toBeCloseTo(form === 'guard' ? 1.78 : 1.9, 1)

    const strike = form === 'hunter' || form === 'duelist' ? 0.4 : 0.74
    for (const [index, side] of [-1, 1, -1].entries()) {
      actor.pose('attack', strike, 0, index + 1)
      const fist = actor.root.getObjectByName('Hand' + side)!.getWorldPosition(new Vector3())
      expect(fist.z).toBeLessThan(-0.4)
      expect(Math.abs(fist.x)).toBeLessThan(0.35)
    }
    actor.dispose()
  })

  it('shares geometry until the final enemy despawns while keeping poses independent', () => {
    const first = createActor('guard')
    const second = createActor('guard')
    const a = first.root.children[0] as SkinnedMesh
    const b = second.root.children[0] as SkinnedMesh
    const dispose = vi.spyOn(a.geometry, 'dispose')
    expect(a.geometry).toBe(b.geometry)
    expect(a.skeleton).not.toBe(b.skeleton)
    first.pose('dead', 1, 0)
    expect(a.skeleton.bones[0].position.y).toBeLessThan(b.skeleton.bones[0].position.y)
    first.dispose()
    first.dispose()
    expect(dispose).not.toHaveBeenCalled()
    second.dispose()
    expect(dispose).toHaveBeenCalledOnce()
  })
})
