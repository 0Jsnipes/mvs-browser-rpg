import { Raycaster, Vector3, type Object3D } from 'three'

function belongsToRoot(object: Object3D, root: Object3D) {
  let current: Object3D | null = object
  while (current) {
    if (current === root) return true
    current = current.parent
  }
  return false
}

/** Shortens a follow-camera ray before it crosses a visible world obstacle. */
export function resolveCameraPosition(
  target: Vector3,
  desiredPosition: Vector3,
  raycaster: Raycaster,
  obstacleRoots: Object3D[],
  ignoredRoots: Object3D[] = [],
  padding = 0.32,
  minimumDistance = 0.48,
  directionScratch = new Vector3(),
): Vector3 {
  directionScratch.subVectors(desiredPosition, target)
  const desiredDistance = directionScratch.length()
  if (desiredDistance <= minimumDistance) return desiredPosition

  directionScratch.multiplyScalar(1 / desiredDistance)
  raycaster.set(target, directionScratch)
  raycaster.near = 0
  raycaster.far = desiredDistance
  const obstruction = raycaster.intersectObjects(obstacleRoots, true).find((hit) =>
    !ignoredRoots.some((root) => belongsToRoot(hit.object, root)),
  )
  if (!obstruction) return desiredPosition

  const safeDistance = Math.max(minimumDistance, Math.min(desiredDistance, obstruction.distance - padding))
  return desiredPosition.copy(target).addScaledVector(directionScratch, safeDistance)
}
