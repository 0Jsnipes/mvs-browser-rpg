import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import {
  AnimationMixer,
  Box3,
  LoopOnce,
  LoopRepeat,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Vector3,
  type AnimationAction,
  type Material,
} from 'three'
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js'
import {
  characterAssetRegistry,
  getAppearanceOverrides,
  type CharacterAnimationState,
  type CharacterMaterialOverride,
  type CharacterModelId,
} from './characterRegistry'
import { getModelRoot } from './modelScene'

export type { CharacterModelId } from './characterRegistry'

interface CharacterModelProps {
  character: CharacterModelId
  appearance?: string
  animationStateRef?: RefObject<CharacterAnimationState>
  leftArmRef?: RefObject<Object3D | null>
  rightArmRef?: RefObject<Object3D | null>
  leftLegRef?: RefObject<Object3D | null>
  rightLegRef?: RefObject<Object3D | null>
  chestMaterialRef?: RefObject<MeshStandardMaterial | null>
}

function cloneModel(source: Object3D, overrides: Record<string, CharacterMaterialOverride>): Object3D {
  const clone = cloneSkeleton(source)
  clone.traverse((object) => {
    if (!(object instanceof Mesh)) return
    object.castShadow = true
    object.receiveShadow = true
    object.material = Array.isArray(object.material)
      ? object.material.map((material) => cloneMaterial(material, overrides[object.name]))
      : cloneMaterial(object.material, overrides[object.name])
  })
  return clone
}

function cloneMaterial(material: Material, override?: CharacterMaterialOverride) {
  const clone = material.clone()
  if (!override || !(clone instanceof MeshStandardMaterial)) return clone
  if (override.color) clone.color.set(override.color)
  if (override.roughness !== undefined) clone.roughness = override.roughness
  if (override.metalness !== undefined) clone.metalness = override.metalness
  if (override.emissive) clone.emissive.set(override.emissive)
  if (override.emissiveIntensity !== undefined) clone.emissiveIntensity = override.emissiveIntensity
  return clone
}

function disposeCloneMaterials(model: Object3D) {
  const materials = new Set<Material>()
  model.traverse((object) => {
    if (!(object instanceof Mesh)) return
    const assigned = Array.isArray(object.material) ? object.material : [object.material]
    for (const material of assigned) {
      materials.add(material)
    }
  })
  materials.forEach((material) => material.dispose())
}

function bindCombatHooks(
  model: Object3D,
  character: CharacterModelId,
  leftArmRef?: RefObject<Object3D | null>,
  rightArmRef?: RefObject<Object3D | null>,
  leftLegRef?: RefObject<Object3D | null>,
  rightLegRef?: RefObject<Object3D | null>,
  chestMaterialRef?: RefObject<MeshStandardMaterial | null>,
) {
  const leftArm = model.getObjectByName('arm_L')
  const rightArm = model.getObjectByName('arm_R')
  const leftLeg = model.getObjectByName('leg_L')
  const rightLeg = model.getObjectByName('leg_R')
  let chest = model.getObjectByName(character === 'dalki' ? 'dalki_torso' : character === 'cadet' || character === 'vampire' ? 'combatant_torso' : 'dummy_chest')
  if (!(chest instanceof Mesh) && character === 'dalki') {
    let largestVolume = 0
    model.traverse((object) => {
      if (!(object instanceof Mesh)) return
      object.geometry.computeBoundingBox()
      const size = object.geometry.boundingBox?.getSize(new Vector3())
      const volume = size ? size.x * size.y * size.z : 0
      if (volume > largestVolume) {
        largestVolume = volume
        chest = object
      }
    })
  }
  if (leftArmRef) leftArmRef.current = leftArm instanceof Object3D ? leftArm : null
  if (rightArmRef) rightArmRef.current = rightArm instanceof Object3D ? rightArm : null
  if (leftLegRef) leftLegRef.current = leftLeg instanceof Object3D ? leftLeg : null
  if (rightLegRef) rightLegRef.current = rightLeg instanceof Object3D ? rightLeg : null
  let resolvedChestMaterial: MeshStandardMaterial | null = null
  if (chestMaterialRef && chest instanceof Mesh) {
    const chestMaterial = Array.isArray(chest.material) ? chest.material[0] : chest.material
    resolvedChestMaterial = chestMaterial instanceof MeshStandardMaterial ? chestMaterial : null
    chestMaterialRef.current = resolvedChestMaterial
  }
  return () => {
    if (leftArmRef && leftArmRef.current === leftArm) leftArmRef.current = null
    if (rightArmRef && rightArmRef.current === rightArm) rightArmRef.current = null
    if (leftLegRef && leftLegRef.current === leftLeg) leftLegRef.current = null
    if (rightLegRef && rightLegRef.current === rightLeg) rightLegRef.current = null
    if (chestMaterialRef && chestMaterialRef.current === resolvedChestMaterial) chestMaterialRef.current = null
  }
}

function animationLoops(state: CharacterAnimationState) {
  return state === 'idle' || state === 'walk' || state === 'run' || state === 'combatIdle' || state === 'npcIdle' || state === 'lookAtPlayer'
}

function RegisteredCharacterModel({ character, appearance = 'default', animationStateRef, leftArmRef, rightArmRef, leftLegRef, rightLegRef, chestMaterialRef }: CharacterModelProps) {
  const definition = characterAssetRegistry[character]
  const { scene, animations } = useGLTF(definition.assetUrl)
  const overrides = getAppearanceOverrides(character, appearance)
  const model = useMemo(() => {
    const source = definition.rootNodeName
      ? getModelRoot(scene, definition.rootNodeName)
        ?? (definition.fallbackCharacter
          ? getModelRoot(scene, characterAssetRegistry[definition.fallbackCharacter].rootNodeName ?? '')
          : null)
      : scene
    if (!source) return null

    const clone = cloneModel(source, overrides)
    if (definition.normalizationHeight) {
      const bounds = new Box3().setFromObject(clone)
      const size = bounds.getSize(new Vector3())
      const center = bounds.getCenter(new Vector3())
      const scale = definition.normalizationHeight / Math.max(size.y, 0.001) * definition.scale
      clone.scale.setScalar(scale)
      clone.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale)
    } else {
      clone.scale.setScalar(definition.scale)
    }
    return clone
  }, [definition, overrides, scene])
  const mixer = useMemo(() => model ? new AnimationMixer(model) : null, [model])
  const activeAction = useRef<{ clipName: string; action: AnimationAction } | null>(null)
  const activeModel = useRef<Object3D | null>(null)

  useLayoutEffect(() => {
    if (!model) return
    activeModel.current = model
    const unbindCombatHooks = bindCombatHooks(model, character, leftArmRef, rightArmRef, leftLegRef, rightLegRef, chestMaterialRef)
    return () => {
      unbindCombatHooks()
      mixer?.stopAllAction()
      if (mixer) mixer.uncacheRoot(model)
      if (activeModel.current === model) activeModel.current = null
      queueMicrotask(() => {
        if (activeModel.current === model) return
        activeAction.current = null
        disposeCloneMaterials(model)
      })
    }
  }, [character, chestMaterialRef, leftArmRef, leftLegRef, mixer, model, rightArmRef, rightLegRef])

  useFrame((_, delta) => {
    if (!model || !mixer) return
    const state = animationStateRef?.current ?? 'idle'
    const clipName = definition.animationClips[state] ?? definition.animationClips.idle
    const clip = clipName ? animations.find((item) => item.name === clipName) : undefined
    if (clip && activeAction.current?.clipName !== clip.name) {
      const nextAction = mixer.clipAction(clip)
      nextAction.reset()
      nextAction.setLoop(animationLoops(state) ? LoopRepeat : LoopOnce, animationLoops(state) ? Infinity : 1)
      nextAction.clampWhenFinished = !animationLoops(state)
      nextAction.fadeIn(0.16).play()
      activeAction.current?.action.fadeOut(0.16)
      activeAction.current = { clipName: clip.name, action: nextAction }
    } else if (!clip && activeAction.current) {
      activeAction.current.action.fadeOut(0.16)
      activeAction.current = null
    }
    mixer.update(delta)
  })

  if (!model) return null
  return <group rotation-y={definition.facingOffsetRadians}><primitive object={model} /></group>
}

export function CharacterModel(props: CharacterModelProps) {
  return <RegisteredCharacterModel key={props.character} {...props} />
}
