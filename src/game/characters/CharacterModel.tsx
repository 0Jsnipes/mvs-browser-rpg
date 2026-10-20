import { useGLTF } from '@react-three/drei'
import { useLayoutEffect, useMemo, type RefObject } from 'react'
import { Box3, Mesh, MeshStandardMaterial, Object3D, Vector3 } from 'three'
import { getModelRoot } from './modelScene'

export type CharacterModelId = 'quinn' | 'griff' | 'instructor' | 'dummy' | 'cadet' | 'vampire' | 'dalki'

interface CharacterModelProps {
  character: CharacterModelId
  leftArmRef?: RefObject<Object3D | null>
  rightArmRef?: RefObject<Object3D | null>
  leftLegRef?: RefObject<Object3D | null>
  rightLegRef?: RefObject<Object3D | null>
  chestMaterialRef?: RefObject<MeshStandardMaterial | null>
}

export function CharacterModel(props: CharacterModelProps) {
  return props.character === 'dalki'
    ? <MeshyDalkiModel {...props} />
    : <ProceduralCharacterModel {...props} />
}

function cloneMeshes(scene: Object3D): Object3D {
  const clone = scene.clone(true)
  clone.traverse((object) => {
    if (!(object instanceof Mesh)) return
    object.castShadow = true
    object.receiveShadow = true
    object.material = Array.isArray(object.material)
      ? object.material.map((item) => item.clone())
      : object.material.clone()
  })
  return clone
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

function ProceduralCharacterModel({ character, leftArmRef, rightArmRef, leftLegRef, rightLegRef, chestMaterialRef }: CharacterModelProps) {
  const { scene } = useGLTF('/assets/characters.glb')
  const model = useMemo(() => {
    const source = getModelRoot(scene, `model_${character}`)
    return source ? cloneMeshes(source) : null
  }, [character, scene])

  useLayoutEffect(() => {
    if (!model) return
    return bindCombatHooks(model, character, leftArmRef, rightArmRef, leftLegRef, rightLegRef, chestMaterialRef)
  }, [character, chestMaterialRef, leftArmRef, leftLegRef, model, rightArmRef, rightLegRef])

  return model ? <primitive object={model} /> : null
}

function MeshyDalkiModel({ leftArmRef, rightArmRef, leftLegRef, rightLegRef, chestMaterialRef }: CharacterModelProps) {
  const { scene } = useGLTF('/assets/dalki.glb')
  const model = useMemo(() => {
    const clone = cloneMeshes(scene)
    const bounds = new Box3().setFromObject(clone)
    const size = bounds.getSize(new Vector3())
    const center = bounds.getCenter(new Vector3())
    const scale = 2.3 / Math.max(size.y, 0.001)
    clone.scale.setScalar(scale)
    clone.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale)
    return clone
  }, [scene])

  useLayoutEffect(() => {
    return bindCombatHooks(model, 'dalki', leftArmRef, rightArmRef, leftLegRef, rightLegRef, chestMaterialRef)
  }, [chestMaterialRef, leftArmRef, leftLegRef, model, rightArmRef, rightLegRef])

  return <primitive object={model} />
}

useGLTF.preload('/assets/characters.glb')
