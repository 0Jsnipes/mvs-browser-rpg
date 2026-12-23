import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, type RefObject } from 'react'
import { Mesh, MeshStandardMaterial, type Material, type Object3D } from 'three'
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js'
import {
  characterAssetRegistry,
  getAppearanceOverrides,
  type CharacterAnimationState,
  type CharacterMaterialOverride,
  type CharacterModelId,
} from './characterRegistry'
import { createClipController } from './clipController'
import { useGameStore } from '../../stores/gameStore'
import { alignCharacter, bindRig, getModelRoot, type CharacterRig } from './modelScene'

export type { CharacterModelId } from './characterRegistry'

interface CharacterModelProps {
  character: CharacterModelId
  appearance?: string
  animationStateRef?: RefObject<CharacterAnimationState>
  rigRef?: RefObject<CharacterRig | null>
}

function cloneMaterial(material: Material, override: CharacterMaterialOverride) {
  const clone = material.clone()
  if (!(clone instanceof MeshStandardMaterial)) return clone
  if (override.color) clone.color.set(override.color)
  if (override.roughness !== undefined) clone.roughness = override.roughness
  if (override.metalness !== undefined) clone.metalness = override.metalness
  if (override.emissive) clone.emissive.set(override.emissive)
  if (override.emissiveIntensity !== undefined) clone.emissiveIntensity = override.emissiveIntensity
  return clone
}

// Materials are cached with the GLB. Clone only overrides and the flashing
// torso, restoring each original before disposing its instance-owned copy.
function applyAppearance(model: Object3D, overrides: Record<string, CharacterMaterialOverride>) {
  const cleanup: (() => void)[] = []
  model.traverse((object) => {
    if (!(object instanceof Mesh)) return
    const override = overrides[object.name] ?? overrides[object.userData.name]
    if (!override) return
    const original = object.material
    const materials = (Array.isArray(original) ? original : [original]).map((item) => cloneMaterial(item, override))
    object.material = Array.isArray(original) ? materials : materials[0]
    cleanup.push(() => {
      object.material = original
      materials.forEach((item) => item.dispose())
    })
  })
  return () => cleanup.forEach((dispose) => dispose())
}

function RegisteredCharacterModel({ character, appearance, animationStateRef, rigRef, allowFallback }: CharacterModelProps & { allowFallback: boolean }) {
  const definition = characterAssetRegistry[character]
  const { scene, animations } = useGLTF(definition.assetUrl)
  const overrides = getAppearanceOverrides(character, appearance)
  const instance = useMemo(() => {
    const source = definition.rootNodeName ? getModelRoot(scene, definition.rootNodeName) : scene
    if (!source) return null
    const clone = cloneSkeleton(source)
    // Extend the existing crown over the nape so the head reads correctly
    // from the follow camera.
    const hair = getModelRoot(clone, `${character}haircap`)
    if (hair) {
      hair.position.set(0, 1.82, 0.046)
      hair.rotation.x = 0.63
      hair.scale.set(0.218, 0.164, 0.226)
    }
    clone.traverse((object) => {
      if (!(object instanceof Mesh)) return
      object.castShadow = true
      object.receiveShadow = true
    })
    return { aligned: alignCharacter(clone, definition), root: clone }
  }, [character, definition, scene])
  const model = instance?.aligned
  const clips = useMemo(
    () => instance ? createClipController(instance.root, animations, definition.animationClips) : null,
    [animations, definition, instance],
  )

  useLayoutEffect(() => {
    if (!model) return
    const restoreAppearance = applyAppearance(model, overrides)
    const ownsPose = () => clips?.ownsPose(animationStateRef?.current ?? 'idle') ?? false
    const rig = rigRef ? bindRig(model, character, ownsPose) : null
    if (rigRef) rigRef.current = rig
    return () => {
      clips?.dispose()
      rig?.chest?.dispose()
      restoreAppearance()
      if (rigRef && rigRef.current === rig) rigRef.current = null
    }
  }, [animationStateRef, character, clips, model, overrides, rigRef])

  useFrame((_, delta) => {
    if (!clips || (rigRef && useGameStore.getState().activeOverlay)) return
    clips.update(animationStateRef?.current ?? 'idle', delta)
  })

  if (!model) {
    return allowFallback && definition.fallbackCharacter
      ? <RegisteredCharacterModel character={definition.fallbackCharacter} appearance={appearance} animationStateRef={animationStateRef} rigRef={rigRef} allowFallback={false} />
      : null
  }
  return <primitive object={model} />
}

export function CharacterModel(props: CharacterModelProps) {
  return <RegisteredCharacterModel key={props.character} {...props} allowFallback />
}

useGLTF.preload(characterAssetRegistry.quinn.assetUrl)
