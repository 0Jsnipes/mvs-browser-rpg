import { describe, expect, it } from 'vitest'
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Vector3 } from 'three'
import { createFollowCamera } from './followCamera'
import { resolveCameraPosition } from './cameraCollision'

function wallAt(z: number) {
  const wall = new Mesh(new BoxGeometry(1, 3, 0.2), new MeshBasicMaterial())
  wall.position.set(0, 1, z)
  wall.updateMatrixWorld(true)
  return wall
}

describe('follow camera collision', () => {
  it('keeps the camera in front of a wall on its follow ray', () => {
    const target = new Vector3(0, 1, 0)
    const desired = new Vector3(0, 1, 5)
    const result = resolveCameraPosition(target, desired, new Raycaster(), [wallAt(2.5)])

    expect(result.z).toBeLessThan(2.5)
    expect(result.z).toBeCloseTo(2.08, 1)
  })

  it('ignores the character subtree and still finds the next obstruction', () => {
    const character = new Group()
    const selfMesh = wallAt(1)
    character.add(selfMesh)
    const worldWall = wallAt(3.5)
    const result = resolveCameraPosition(
      new Vector3(0, 1, 0),
      new Vector3(0, 1, 5),
      new Raycaster(),
      [character, worldWall],
      [character],
    )

    expect(result.z).toBeLessThan(3.5)
    expect(result.z).toBeGreaterThan(1.5)
  })

  it('pulls in immediately at a wall, then smoothly restores follow distance', () => {
    const camera = new PerspectiveCamera()
    const room = new Group()
    const player = { x: 0, y: 0.85, z: 0 }
    camera.position.set(0, 2, 5)
    room.add(wallAt(2.5))
    const follow = createFollowCamera()
    follow(camera, player, 0, 0.25, 'academy', 1 / 60, room)
    expect(camera.position.z).toBeLessThan(2.4)
    const constrained = camera.position.z
    room.clear()
    follow(camera, player, 0, 0.25, 'academy', 1 / 60, room)
    expect(camera.position.z).toBeGreaterThan(constrained)
    expect(camera.position.z).toBeLessThan(3)
  })

  it('leaves a clear camera path at the requested follow distance', () => {
    const desired = new Vector3(0, 2, 5)
    const result = resolveCameraPosition(new Vector3(0, 1, 0), desired.clone(), new Raycaster(), [])
    expect(result.toArray()).toEqual(desired.toArray())
  })
})
