import type { RapierRigidBody } from '@react-three/rapier'
import type { Group } from 'three'
import { NEUTRAL_CHARACTER_BODY_ROTATION } from '../characters/orientation'
import { heading, type HorizontalDirection } from './controls'

type OpponentBody = Pick<RapierRigidBody, 'setEnabled' | 'setTranslation' | 'setRotation' | 'setLinvel'>

export function resetOpponent(body: OpponentBody, visual: Group | null, player: HorizontalDirection) {
  const spawn = { x: 0, y: 0.94, z: -2 }
  body.setEnabled(true)
  body.setTranslation(spawn, true)
  // The visual alone owns heading. Rotating the parent rigid body, too,
  // makes every reset reverse the direction of the visible attack.
  body.setRotation(NEUTRAL_CHARACTER_BODY_ROTATION, true)
  body.setLinvel({ x: 0, y: 0, z: 0 }, true)
  if (visual) {
    visual.rotation.set(0, heading(player.x - spawn.x, player.z - spawn.z, Math.PI), 0)
    visual.position.y = -0.76
    visual.scale.setScalar(1)
  }
}
