import { CapsuleCollider, RigidBody } from '@react-three/rapier'
import { type RefObject } from 'react'
import type { Group, Mesh } from 'three'
import type { RapierRigidBody } from '@react-three/rapier'

interface PlayerCharacterProps {
  bodyRef: RefObject<RapierRigidBody | null>
  visualRef: RefObject<Group | null>
  leftArmRef: RefObject<Group | null>
  rightArmRef: RefObject<Group | null>
  dodgeGlowRef: RefObject<Mesh | null>
}

export function PlayerCharacter({
  bodyRef,
  visualRef,
  leftArmRef,
  rightArmRef,
  dodgeGlowRef,
}: PlayerCharacterProps) {
  return (
    <RigidBody
      ref={bodyRef}
      colliders={false}
      position={[0, 0.98, 3.4]}
      enabledRotations={[false, false, false]}
      linearDamping={1.8}
      canSleep={false}
    >
      <CapsuleCollider args={[0.52, 0.34]} />
      <group ref={visualRef} position={[0, -0.92, 0]}>
        <mesh ref={dodgeGlowRef} position={[0, 1.0, 0]} visible={false}>
          <sphereGeometry args={[0.68, 12, 10]} />
          <meshBasicMaterial color="#a6f0ed" transparent opacity={0.3} depthWrite={false} />
        </mesh>
        <mesh castShadow position={[0, 0.13, 0.02]}>
          <boxGeometry args={[0.42, 0.28, 0.46]} />
          <meshStandardMaterial color="#332f36" roughness={0.88} />
        </mesh>
        <mesh castShadow position={[-0.18, 0.39, 0]}>
          <boxGeometry args={[0.19, 0.32, 0.22]} />
          <meshStandardMaterial color="#27313a" roughness={0.9} />
        </mesh>
        <mesh castShadow position={[0.18, 0.39, 0]}>
          <boxGeometry args={[0.19, 0.32, 0.22]} />
          <meshStandardMaterial color="#27313a" roughness={0.9} />
        </mesh>
        <mesh castShadow position={[0, 0.72, 0]}>
          <boxGeometry args={[0.48, 0.53, 0.3]} />
          <meshStandardMaterial color="#54716c" roughness={0.84} />
        </mesh>
        <mesh castShadow position={[0, 0.48, -0.01]}>
          <boxGeometry args={[0.5, 0.08, 0.32]} />
          <meshStandardMaterial color="#b79a62" metalness={0.18} roughness={0.68} />
        </mesh>
        <group ref={leftArmRef} position={[-0.31, 0.88, 0]}>
          <mesh castShadow position={[0, -0.21, 0]} rotation={[0.12, 0, -0.12]}>
            <boxGeometry args={[0.2, 0.47, 0.22]} />
            <meshStandardMaterial color="#54716c" roughness={0.84} />
          </mesh>
          <mesh castShadow position={[0, -0.47, -0.02]}>
            <icosahedronGeometry args={[0.12, 0]} />
            <meshStandardMaterial color="#a87859" roughness={0.86} />
          </mesh>
        </group>
        <group ref={rightArmRef} position={[0.31, 0.88, 0]}>
          <mesh castShadow position={[0, -0.21, 0]} rotation={[0.12, 0, 0.12]}>
            <boxGeometry args={[0.2, 0.47, 0.22]} />
            <meshStandardMaterial color="#54716c" roughness={0.84} />
          </mesh>
          <mesh castShadow position={[0, -0.47, -0.02]}>
            <icosahedronGeometry args={[0.12, 0]} />
            <meshStandardMaterial color="#a87859" roughness={0.86} />
          </mesh>
        </group>
        <mesh castShadow position={[0, 1.14, -0.01]}>
          <cylinderGeometry args={[0.1, 0.13, 0.16, 7]} />
          <meshStandardMaterial color="#a87859" roughness={0.86} />
        </mesh>
        <mesh castShadow position={[0, 1.39, 0]}>
          <icosahedronGeometry args={[0.25, 1]} />
          <meshStandardMaterial color="#c09170" roughness={0.92} />
        </mesh>
        <mesh castShadow position={[0, 1.55, 0.025]}>
          <boxGeometry args={[0.43, 0.12, 0.34]} />
          <meshStandardMaterial color="#272a32" roughness={0.96} />
        </mesh>
        <mesh position={[0, 1.4, -0.226]}>
          <boxGeometry args={[0.14, 0.035, 0.025]} />
          <meshStandardMaterial color="#6e292d" emissive="#26090a" />
        </mesh>
      </group>
    </RigidBody>
  )
}
