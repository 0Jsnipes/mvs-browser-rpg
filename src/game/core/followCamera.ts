import { MathUtils, Vector3, type Camera } from 'three'
import { GAMEPLAY_PACING } from './pacing'

interface PlayerPosition { x: number; y: number; z: number }

export function cameraLimits(location: string) {
  if (location === 'yard') return { x: 9.08, z: 9.08 }
  if (location === 'bus') return { x: 5.26, z: 7.4 }
  return { x: 9.36, z: 7.34 }
}

export function createFollowCamera() {
  const target = new Vector3()
  const wanted = new Vector3()

  return (
    camera: Camera, player: PlayerPosition, yaw: number, pitch: number,
    location: string, delta: number,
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
    position.lerp(wanted, 1 - Math.exp(-GAMEPLAY_PACING.cameraFollowSpeed * delta))
    // Clamp after smoothing so even the first frame after a teleport stays
    // inside the room. Gain elevation as the player backs against the wall.
    position.x = MathUtils.clamp(position.x, -bounds.x, bounds.x)
    position.z = MathUtils.clamp(position.z, -bounds.z, bounds.z)
    const clearance = Math.hypot(position.x - player.x, position.z - player.z)
    const rise = Math.max(0, 1 - clearance / 3)
    position.y = Math.max(position.y, target.y + 3.3 * rise)
    if (clearance < 1.4) {
      // Keep an unambiguous view direction even directly above the head.
      target.x = position.x - Math.sin(yaw) * 1.4
      target.z = position.z - Math.cos(yaw) * 1.4
    }
    camera.lookAt(target)
  }
}
