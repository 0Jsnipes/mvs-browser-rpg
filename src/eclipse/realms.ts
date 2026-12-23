import * as THREE from 'three'
import { architecture } from './world/architecture'
import { atmosphere, dust } from './world/atmosphere'
import { buildCourt } from './world/court'
import { Masonry } from './world/masonry'
import { realms } from './world/palettes'

/** Adds one self-contained stage. Scene fog is restored on exit. */
export function createRealm(scene: THREE.Scene, index: number) {
  const p = realms[index]
  const previous = scene.fog
  const fog = new THREE.FogExp2(p.sky[2], [0.021, 0.024, 0.027, 0.023, 0.019][index])
  scene.fog = fog
  const root = new THREE.Group()
  root.name = 'Eclipse • stage ' + (index + 1)
  const sun = new THREE.DirectionalLight(p.key, 2.22)
  sun.position.set(-10, 15, -8)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -13, right: 13, bottom: -13, top: 13, near: 0.6, far: 42 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.023
  sun.shadow.bias = -0.0003
  const rim = new THREE.DirectionalLight(p.glow, 1.12)
  rim.position.set(9, 6, 8)
  root.add(sun, sun.target, rim, new THREE.HemisphereLight(p.fill, 0x906776, 1.62))

  const sky = atmosphere(root, index)
  const court = buildCourt(root, index)
  const city = new Masonry(index)
  architecture(city)
  city.flush(root)
  const motes = dust(root, index, city.lamps)
  scene.add(root)
  return {
    update(t: number, player: THREE.Vector3) {
      sky.update(t)
      court.update(t)
      motes(t)
      rim.position.set(9 + player.x * 0.19, 6, 8 + player.z * 0.19)
    },
    dispose() {
      root.removeFromParent()
      if (scene.fog === fog) scene.fog = previous
      sun.shadow.dispose()
      sky.dispose()
      court.dispose()
      const materials = new Set<THREE.Material>()
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose()
          materials.add(obj.material)
          if (obj instanceof THREE.InstancedMesh) obj.dispose()
        }
      })
      materials.forEach((m) => m.dispose())
    },
  }
}
