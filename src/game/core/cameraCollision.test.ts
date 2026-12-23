import { describe, expect, it } from 'vitest'
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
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

  it('leaves a clear camera path at the requested follow distance', () => {
    const desired = new Vector3(0, 2, 5)
    const result = resolveCameraPosition(new Vector3(0, 1, 0), desired.clone(), new Raycaster(), [])
    expect(result.toArray()).toEqual(desired.toArray())
  })
})
