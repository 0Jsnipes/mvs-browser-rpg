import { describe, expect, it } from 'vitest'
import { Object3D } from 'three'
import { getModelRoot } from './modelScene'

describe('getModelRoot', () => {
  it('accepts glTF node roots that Three.js loads as Object3D', () => {
    const scene = new Object3D()
    const model = new Object3D()
    model.name = 'model_quinn'
    scene.add(model)

    expect(getModelRoot(scene, 'model_quinn')).toBe(model)
  })

  it('returns null when the requested model is absent', () => {
    expect(getModelRoot(new Object3D(), 'model_missing')).toBeNull()
  })
})
