import { Object3D } from 'three'

export function getModelRoot(scene: Object3D, nodeName: string): Object3D | null {
  const root = scene.getObjectByName(nodeName)
  return root instanceof Object3D ? root : null
}
