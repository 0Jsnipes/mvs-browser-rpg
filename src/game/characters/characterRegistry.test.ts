import { describe, expect, it } from 'vitest'
import { characterAssetRegistry, getAppearanceOverrides } from './characterRegistry'

describe('character asset registry', () => {
  it('lists a source, forward offset, collision size, and rig map for every character', () => {
    for (const definition of Object.values(characterAssetRegistry)) {
      expect(definition.assetUrl).toMatch(/^\/assets\/.+\.glb$/)
      expect(Number.isFinite(definition.facingOffsetRadians)).toBe(true)
      expect(definition.collider.radius).toBeGreaterThan(0)
      expect(definition.collider.halfHeight).toBeGreaterThan(0)
      expect(definition.animationClips).toBeDefined()
      expect(definition.appearanceVariants.default).toBeDefined()
    }
  })

  it('preserves current shared negative-Z assets and Dalki scale normalization', () => {
    expect(characterAssetRegistry.quinn.rootNodeName).toBe('model_quinn')
    expect(characterAssetRegistry.quinn.facingOffsetRadians).toBe(0)
    expect(characterAssetRegistry.dalki.normalizationHeight).toBe(2.3)
    expect(characterAssetRegistry.dalki.facingOffsetRadians).toBe(Math.PI)
    expect(characterAssetRegistry.dalki.animationClips).not.toBe(characterAssetRegistry.cadet.animationClips)
  })

  it('falls back to default appearance overrides for an unknown variant', () => {
    expect(getAppearanceOverrides('quinn', 'unlisted')).toEqual({})
  })
})
