import { CapsuleCollider, RigidBody } from '@react-three/rapier'
import type { RefObject } from 'react'
import type { Group } from 'three'
import { academyInstructor } from '../../content/characters/instructor'
import { CharacterModel } from './CharacterModel'
import { characterAssetRegistry } from './characterRegistry'

export function Instructor({ visualRef }: { visualRef: RefObject<Group | null> }) {
  const collider = characterAssetRegistry.instructor.collider
  return (
    <RigidBody type="fixed" colliders={false} position={academyInstructor.position}>
      <CapsuleCollider args={[collider.halfHeight, collider.radius]} />
      <group ref={visualRef} position={[0, -0.88, 0]}>
        <CharacterModel character="instructor" />
      </group>
    </RigidBody>
  )
}
