import { CapsuleCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import type { RefObject } from 'react'
import { academyInstructor } from '../../content/characters/instructor'
import { characterAssetRegistry } from './characterRegistry'
import { StoryActor } from './StoryActor'

export function Instructor({ playerRef }: { playerRef: RefObject<RapierRigidBody | null> }) {
  const [x, , z] = academyInstructor.position
  const collider = characterAssetRegistry.instructor.collider
  return (
    <>
      <RigidBody type="fixed" colliders={false} position={academyInstructor.position}>
        <CapsuleCollider args={[collider.halfHeight, collider.radius]} />
      </RigidBody>
      <StoryActor
        character="instructor"
        playerBodyRef={playerRef}
        position={[x, 0, z]}
        isInteractionTarget
        interactionRange={academyInstructor.interactionRange}
      />
    </>
  )
}
