import { Box3, Group, Mesh, MeshStandardMaterial, Object3D, Vector3 } from 'three'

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

export function bindRig(model: Object3D, kind: string) {
  return {
    leftArm: getModelRoot(model, 'arm_L'),
    rightArm: getModelRoot(model, 'arm_R'),
    leftLeg: getModelRoot(model, 'leg_L'),
    rightLeg: getModelRoot(model, 'leg_R'),
    chest: bindChest(model, kind),
  }
}

export type CharacterRig = ReturnType<typeof bindRig>

export function orientDalki(model: Object3D) {
  // This import faces +Z. Its tail spans almost half the bounds behind the
  // feet, so center the stance on the collider before reversing the import.
  const bounds = new Box3().setFromObject(model)
  const size = bounds.getSize(new Vector3())
  const center = bounds.getCenter(new Vector3())
  model.position.set(-center.x, -bounds.min.y, -center.z - 0.18 * size.z)
  const aligned = new Group()
  aligned.add(model)
  aligned.rotation.y = Math.PI
  aligned.scale.setScalar(2.3 / Math.max(size.y, 0.001))
  return aligned
}
