import { CapsuleCollider, RigidBody } from '@react-three/rapier'
import type { RefObject } from 'react'
import type { Group } from 'three'
import { academyInstructor } from '../../content/characters/instructor'
import { CharacterModel } from './CharacterModel'

export function Instructor({ visualRef }: { visualRef: RefObject<Group | null> }) {
  return (
    <RigidBody type="fixed" colliders={false} position={academyInstructor.position}>
      <CapsuleCollider args={[0.56, 0.3]} />
      <group ref={visualRef} position={[0, -0.88, 0]}>
        <CharacterModel character="instructor" />
      </group>
    </RigidBody>
  )
}
