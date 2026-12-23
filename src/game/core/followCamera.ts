import { MathUtils, Raycaster, Vector3, type Camera, type Group } from 'three'
import { GAMEPLAY_PACING } from './pacing'
import { resolveCameraPosition } from './cameraCollision'

interface PlayerPosition { x: number; y: number; z: number }

export function cameraLimits(location: string) {
  if (location === 'yard') return { x: 9.08, z: 9.08 }
  if (location === 'bus') return { x: 5.26, z: 7.4 }
  return { x: 9.36, z: 7.34 }
}

export function createFollowCamera() {
  const target = new Vector3()
  const wanted = new Vector3()
  const direction = new Vector3()
  const raycaster = new Raycaster()

  return (
    camera: Camera, player: PlayerPosition, yaw: number, pitch: number,
    location: string, delta: number, obstacles?: Group | null,
  ) => {
    const bounds = cameraLimits(location)
    const distance = location === 'yard' ? 6.3 : 5.2
    target.set(player.x, player.y + 0.36, player.z)
    wanted.set(
      player.x + Math.sin(yaw) * Math.cos(pitch) * distance,
      player.y + 1.2 + Math.sin(pitch) * distance,
      player.z + Math.cos(yaw) * Math.cos(pitch) * distance,
    )
    const position = camera.position
    const closing = target.distanceToSquared(wanted) < target.distanceToSquared(position)
    const rate = GAMEPLAY_PACING.cameraFollowSpeed * (closing ? 2 : 1)
    position.lerp(wanted, 1 - Math.exp(-rate * delta))
    // Clamp after smoothing, including the first frame following a teleport.
    position.x = MathUtils.clamp(position.x, -bounds.x, bounds.x)
    position.z = MathUtils.clamp(position.z, -bounds.z, bounds.z)
    const clearance = Math.hypot(position.x - player.x, position.z - player.z)
    const rise = Math.max(0, 1 - clearance / 3)
    position.y = Math.max(position.y, target.y + 3.3 * rise)

    // Test the actual smoothed path so circling an obstacle never takes the
    // camera through it. Only scenery participates, not the player, NPCs or VFX.
    if (obstacles) {
      resolveCameraPosition(target, position, raycaster, obstacles.children, [], 0.32, 0.48, direction)
    }
    if (Math.hypot(position.x - player.x, position.z - player.z) < 1.4) {
      target.x = position.x - Math.sin(yaw) * 1.4
      target.z = position.z - Math.cos(yaw) * 1.4
    }
    camera.lookAt(target)
  }
}
