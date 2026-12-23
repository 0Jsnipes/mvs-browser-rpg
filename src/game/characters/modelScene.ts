import { Box3, Group, Mesh, MeshStandardMaterial, Object3D, Vector3 } from 'three'
import { characterAssetRegistry, type CharacterAssetDefinition } from './characterRegistry'

export function getModelRoot(scene: Object3D, nodeName: string): Object3D | null {
  // GLTFLoader gives repeated names such as cadet's arm_R a numeric suffix.
  // userData.name preserves each original name within the character subtree.
  let match = scene.getObjectByName(nodeName)
  if (!match) scene.traverse((node) => {
    if (node.userData.name === nodeName) match = node
  })
  return match ?? null
}

function bindChest(model: Object3D, kind: string) {
  // Only the material that flashes on hit needs a per-instance copy.
  const chest = kind === 'dalki'
    ? model.getObjectByProperty('isMesh', true)
    : getModelRoot(model, kind === 'dummy' ? 'dummy_chest' : 'combatant_torso')
  if (!(chest instanceof Mesh)) return null
  const original = chest.material
  const source = Array.isArray(original) ? original[0] : original
  if (!(source instanceof MeshStandardMaterial)) return null
  const material = source.clone()
  chest.material = Array.isArray(original) ? [material, ...original.slice(1)] : material
  return {
    material,
    color: material.color.clone(),
    emissive: material.emissive.clone(),
    intensity: material.emissiveIntensity,
    dispose() {
      chest.material = original
      material.dispose()
    },
  }
}

export function bindRig(model: Object3D, kind: string, ownsPose = () => false) {
  return {
    ownsPose,
    leftArm: getModelRoot(model, 'arm_L'),
    rightArm: getModelRoot(model, 'arm_R'),
    leftLeg: getModelRoot(model, 'leg_L'),
    rightLeg: getModelRoot(model, 'leg_R'),
    chest: bindChest(model, kind),
  }
}

export type CharacterRig = ReturnType<typeof bindRig>

// The wrapper owns normalization. Preserve authored transforms and keep
// the facing correction independent of animated root-bone channels.
export function alignCharacter(model: Object3D, definition: CharacterAssetDefinition) {
  const aligned = new Group()
  const pivot = new Group()
  pivot.add(model)
  aligned.add(pivot)
  aligned.rotation.y = definition.facingOffsetRadians
  let scale = definition.scale
  if (definition.normalizationHeight) {
    const bounds = new Box3().setFromObject(model)
    if (!bounds.isEmpty()) {
      const size = bounds.getSize(new Vector3())
      const center = bounds.getCenter(new Vector3())
      pivot.position.set(-center.x, -bounds.min.y, -center.z - (definition.stanceOffsetZ ?? 0) * size.z)
      scale *= definition.normalizationHeight / Math.max(size.y, 0.001)
    }
  }
  aligned.scale.setScalar(scale)
  return aligned
}

export function orientDalki(model: Object3D) {
  return alignCharacter(model, characterAssetRegistry.dalki)
}
