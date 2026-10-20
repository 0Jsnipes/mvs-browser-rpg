export interface MovementKeys {
  forward: boolean
  backward: boolean
  left: boolean
  right: boolean
}

export interface HorizontalDirection {
  x: number
  z: number
}

export function cameraRelativeDirection(keys: MovementKeys, yaw: number): HorizontalDirection {
  const forwardInput = Number(keys.forward) - Number(keys.backward)
  const rightInput = Number(keys.right) - Number(keys.left)
  const forward = { x: -Math.sin(yaw), z: -Math.cos(yaw) }
  const right = { x: Math.cos(yaw), z: -Math.sin(yaw) }
  const x = forward.x * forwardInput + right.x * rightInput
  const z = forward.z * forwardInput + right.z * rightInput
  const length = Math.hypot(x, z)

  if (length === 0) return { x: 0, z: 0 }
  return { x: x / length, z: z / length }
}
