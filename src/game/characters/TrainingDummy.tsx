import { CapsuleCollider, RigidBody } from '@react-three/rapier'
import { type RefObject } from 'react'
import type { Group, Mesh, MeshStandardMaterial } from 'three'
import type { RapierRigidBody } from '@react-three/rapier'

interface TrainingDummyProps {
  bodyRef: RefObject<RapierRigidBody | null>
  visualRef: RefObject<Group | null>
  telegraphRef: RefObject<Mesh | null>
  chestMaterialRef: RefObject<MeshStandardMaterial | null>
}

export function TrainingDummy({ bodyRef, visualRef, telegraphRef, chestMaterialRef }: TrainingDummyProps) {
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
      <group ref={visualRef} position={[0, -0.89, 0]}>
        <mesh ref={telegraphRef} position={[0, 1.8, 0]} visible={false}>
          <torusGeometry args={[0.34, 0.045, 8, 24]} />
          <meshStandardMaterial color="#f0ad63" emissive="#9a461d" emissiveIntensity={1.4} />
        </mesh>
        <mesh castShadow position={[0, 0.1, 0]}>
          <cylinderGeometry args={[0.31, 0.38, 0.2, 7]} />
          <meshStandardMaterial color="#4d4a46" roughness={0.92} />
        </mesh>
        <mesh castShadow position={[0, 0.85, 0]}>
          <boxGeometry args={[0.7, 0.76, 0.38]} />
          <meshStandardMaterial ref={chestMaterialRef} color="#936542" roughness={0.95} />
        </mesh>
        <mesh castShadow position={[0, 0.89, -0.2]}>
          <boxGeometry args={[0.12, 0.72, 0.08]} />
          <meshStandardMaterial color="#d1b27e" roughness={0.8} />
        </mesh>
        <mesh castShadow position={[-0.48, 0.92, 0]} rotation={[0, 0, -0.16]}>
          <boxGeometry args={[0.22, 0.68, 0.22]} />
          <meshStandardMaterial color="#765236" roughness={0.96} />
        </mesh>
        <mesh castShadow position={[0.48, 0.92, 0]} rotation={[0, 0, 0.16]}>
          <boxGeometry args={[0.22, 0.68, 0.22]} />
          <meshStandardMaterial color="#765236" roughness={0.96} />
        </mesh>
        <mesh castShadow position={[0, 1.52, 0]}>
          <icosahedronGeometry args={[0.34, 0]} />
          <meshStandardMaterial color="#8a6849" roughness={0.98} />
        </mesh>
        <mesh position={[0, 1.54, -0.3]}>
          <boxGeometry args={[0.21, 0.065, 0.04]} />
          <meshStandardMaterial color="#e6ad62" emissive="#6d310f" emissiveIntensity={0.8} />
        </mesh>
      </group>
    </RigidBody>
  )
}
