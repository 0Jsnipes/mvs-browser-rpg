import { CapsuleCollider, RigidBody } from '@react-three/rapier'
import { academyInstructor } from '../../content/characters/instructor'
import { CharacterModel } from './CharacterModel'

export function Instructor() {
  return (
    <RigidBody type="fixed" colliders={false} position={academyInstructor.position}>
      <CapsuleCollider args={[0.56, 0.3]} />
      <group position={[0, -0.88, 0]}>
        <CharacterModel character="instructor" />
      </group>
    </RigidBody>
  )
}
