import { CapsuleCollider, RigidBody } from '@react-three/rapier'
import { type RefObject } from 'react'
import type { Group, Mesh } from 'three'
import type { RapierRigidBody } from '@react-three/rapier'
import type { CharacterRig } from './modelScene'
import { CharacterModel } from './CharacterModel'

type CombatModelId = 'dummy' | 'cadet' | 'vampire' | 'dalki'

interface TrainingDummyProps {
  bodyRef: RefObject<RapierRigidBody | null>
  visualRef: RefObject<Group | null>
  telegraphRef: RefObject<Mesh | null>
  rigRef: RefObject<CharacterRig | null>
  modelId?: CombatModelId
}

export function TrainingDummy({ bodyRef, visualRef, telegraphRef, rigRef, modelId = 'dummy' }: TrainingDummyProps) {
  return (
    <RigidBody
      ref={bodyRef}
      colliders={false}
      position={[0, 0.94, -2.0]}
      enabledRotations={[false, false, false]}
      linearDamping={3}
      canSleep={false}
    >
      <CapsuleCollider args={[0.48, 0.3]} />
      <group ref={visualRef} position={[0, -0.76, 0]} rotation={[0, Math.PI, 0]}>
        <mesh ref={telegraphRef} position={[0, modelId === 'dalki' ? 2.58 : 2.26, 0]} visible={false}>
          <torusGeometry args={[0.34, 0.045, 8, 24]} />
          <meshStandardMaterial color="#f0ad63" emissive="#9a461d" emissiveIntensity={1.4} />
        </mesh>
        <CharacterModel character={modelId} rigRef={rigRef} />
      </group>
    </RigidBody>
  )
}
