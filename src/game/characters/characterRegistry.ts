export type CharacterModelId = 'quinn' | 'griff' | 'instructor' | 'dummy' | 'cadet' | 'vampire' | 'dalki'

export type CharacterAnimationState =
  | 'idle' | 'walk' | 'run' | 'combatIdle' | 'jump' | 'fall' | 'land'
  | 'light1Startup' | 'light1Active' | 'light1Recovery'
  | 'light2Startup' | 'light2Active' | 'light2Recovery'
  | 'light3Startup' | 'light3Active' | 'light3Recovery'
  | 'heavyStartup' | 'heavyActive' | 'heavyRecovery'
  | 'finisherStartup' | 'finisherActive' | 'finisherRecovery'
  | 'dodge' | 'dodgeRecovery' | 'takeDamage' | 'stagger' | 'death'
  | 'npcIdle' | 'lookAtPlayer' | 'dialogueGesture'

export interface CharacterColliderDimensions {
  halfHeight: number
  radius: number
}

export interface CharacterMaterialOverride {
  color?: string
  roughness?: number
  metalness?: number
  emissive?: string
  emissiveIntensity?: number
}

export interface CharacterAssetDefinition {
  assetUrl: string
  rootNodeName?: string
  scale: number
  normalizationHeight?: number
  /** Signed fraction of model depth from its bounds center to its feet. */
  stanceOffsetZ?: number
  facingOffsetRadians: number
  collider: CharacterColliderDimensions
  animationClips: Partial<Record<CharacterAnimationState, string>>
  appearanceVariants: Record<string, Record<string, CharacterMaterialOverride>>
  fallbackCharacter?: CharacterModelId
}

const packUrl = '/assets/characters.glb'
const enemyCollider = { halfHeight: 0.48, radius: 0.3 }
const emptyRigAndVariants = () => ({
  animationClips: {},
  appearanceVariants: { default: {} },
}) satisfies Pick<CharacterAssetDefinition, 'animationClips' | 'appearanceVariants'>

/**
 * Model loading, visual orientation, rig clip names, appearance overrides, and
 * collision dimensions stay in one data registry. Existing GLBs currently
 * have no usable skeletal clips; mappings remain empty until rigged assets land.
 */
export const characterAssetRegistry: Record<CharacterModelId, CharacterAssetDefinition> = {
  quinn: {
    assetUrl: packUrl,
    rootNodeName: 'model_quinn',
    scale: 1,
    facingOffsetRadians: 0,
    collider: { halfHeight: 0.52, radius: 0.34 },
    fallbackCharacter: 'cadet',
    ...emptyRigAndVariants(),
  },
  griff: {
    assetUrl: packUrl,
    rootNodeName: 'model_griff',
    scale: 1,
    facingOffsetRadians: 0,
    collider: enemyCollider,
    fallbackCharacter: 'cadet',
    ...emptyRigAndVariants(),
  },
  instructor: {
    assetUrl: packUrl,
    rootNodeName: 'model_instructor',
    scale: 1,
    facingOffsetRadians: 0,
    collider: { halfHeight: 0.56, radius: 0.3 },
    fallbackCharacter: 'cadet',
    ...emptyRigAndVariants(),
  },
  dummy: {
    assetUrl: packUrl,
    rootNodeName: 'model_dummy',
    scale: 1,
    facingOffsetRadians: 0,
    collider: enemyCollider,
    fallbackCharacter: 'cadet',
    ...emptyRigAndVariants(),
  },
  cadet: {
    assetUrl: packUrl,
    rootNodeName: 'model_cadet',
    scale: 1,
    facingOffsetRadians: 0,
    collider: enemyCollider,
    ...emptyRigAndVariants(),
  },
  vampire: {
    assetUrl: packUrl,
    rootNodeName: 'model_vampire',
    scale: 1,
    facingOffsetRadians: 0,
    collider: enemyCollider,
    ...emptyRigAndVariants(),
  },
  dalki: {
    assetUrl: '/assets/dalki.glb',
    scale: 1,
    // The standalone import faces +Z and its tail shifts the bounds center.
    normalizationHeight: 2.3,
    stanceOffsetZ: 0.18,
    facingOffsetRadians: Math.PI,
    collider: enemyCollider,
    ...emptyRigAndVariants(),
  },
}

export function getAppearanceOverrides(character: CharacterModelId, variant = 'default') {
  const variants = characterAssetRegistry[character].appearanceVariants
  return variants[variant] ?? variants.default ?? {}
}
