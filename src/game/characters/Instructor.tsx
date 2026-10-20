import { CapsuleCollider, RigidBody } from '@react-three/rapier'
import { academyInstructor } from '../../content/characters/instructor'

export function Instructor() {
  return (
    <RigidBody type="fixed" colliders={false} position={academyInstructor.position}>
      <CapsuleCollider args={[0.56, 0.3]} />
      <group position={[0, -0.88, 0]}>
        <mesh castShadow position={[0, 0.18, 0]}>
          <cylinderGeometry args={[0.32, 0.4, 0.22, 7]} />
          <meshStandardMaterial color="#353b3a" roughness={0.8} />
        </mesh>
        <mesh castShadow position={[0, 0.92, 0]}>
          <boxGeometry args={[0.7, 0.9, 0.42]} />
          <meshStandardMaterial color="#593c42" roughness={0.78} />
        </mesh>
        <mesh castShadow position={[0, 1.58, 0]}>
          <icosahedronGeometry args={[0.31, 1]} />
          <meshStandardMaterial color="#c6a88d" roughness={0.86} />
        </mesh>
        <mesh castShadow position={[0, 1.16, 0.232]}>
          <boxGeometry args={[0.3, 0.2, 0.04]} />
          <meshStandardMaterial color="#bd9d62" metalness={0.18} roughness={0.55} />
        </mesh>
        <mesh position={[0, 2.15, 0]}>
          <torusGeometry args={[0.43, 0.025, 6, 24]} />
          <meshStandardMaterial color="#d5b770" emissive="#6a4418" emissiveIntensity={0.35} />
        </mesh>
      </group>
    </RigidBody>
  )
}
