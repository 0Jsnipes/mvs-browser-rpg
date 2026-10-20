import { CapsuleCollider, RigidBody } from '@react-three/rapier'
import { type RefObject } from 'react'
import type { Group, Mesh, Object3D } from 'three'
import type { RapierRigidBody } from '@react-three/rapier'
import { CharacterModel } from './CharacterModel'
import { characterAssetRegistry } from './characterRegistry'
import type { CharacterAnimationState } from './characterRegistry'

interface PlayerCharacterProps {
  bodyRef: RefObject<RapierRigidBody | null>
  visualRef: RefObject<Group | null>
  leftArmRef: RefObject<Object3D | null>
  rightArmRef: RefObject<Object3D | null>
  leftLegRef: RefObject<Object3D | null>
  rightLegRef: RefObject<Object3D | null>
  dodgeGlowRef: RefObject<Mesh | null>
  animationStateRef?: RefObject<CharacterAnimationState>
  spawnPosition?: [number, number, number]
}

export function PlayerCharacter({
  bodyRef,
  visualRef,
  leftArmRef,
  rightArmRef,
  leftLegRef,
  rightLegRef,
  dodgeGlowRef,
  animationStateRef,
  spawnPosition = [0, 0.98, 3.4],
}: PlayerCharacterProps) {
  const collider = characterAssetRegistry.quinn.collider
  return (
    <RigidBody
      ref={bodyRef}
      colliders={false}
      position={spawnPosition}
      enabledRotations={[false, false, false]}
      linearDamping={1.8}
      canSleep={false}
    >
      <CapsuleCollider args={[collider.halfHeight, collider.radius]} />
      <group ref={visualRef} position={[0, -0.92, 0]}>
        <mesh ref={dodgeGlowRef} position={[0, 1.0, 0]} visible={false}>
          <sphereGeometry args={[0.68, 12, 10]} />
          <meshBasicMaterial color="#a6f0ed" transparent opacity={0.3} depthWrite={false} />
        </mesh>
        <CharacterModel character="quinn" animationStateRef={animationStateRef} leftArmRef={leftArmRef} rightArmRef={rightArmRef} leftLegRef={leftLegRef} rightLegRef={rightLegRef} />
      </group>
    </RigidBody>
  )
}
