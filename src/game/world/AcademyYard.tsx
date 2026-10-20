import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { DoubleSide } from 'three'

interface WallProps {
  position: [number, number, number]
  halfSize: [number, number, number]
  color?: string
}

const WALLS: WallProps[] = [
  { position: [-9.65, 1.48, 0], halfSize: [0.35, 1.48, 9.7] },
  { position: [9.65, 1.48, 0], halfSize: [0.35, 1.48, 9.7] },
  { position: [0, 1.48, 9.65], halfSize: [9.7, 1.48, 0.35] },
  { position: [-6.4, 1.48, -9.65], halfSize: [3.3, 1.48, 0.35], color: '#74766f' },
  { position: [6.4, 1.48, -9.65], halfSize: [3.3, 1.48, 0.35], color: '#74766f' },
  { position: [0, 3.1, -9.65], halfSize: [2.8, 0.28, 0.35], color: '#6d6f69' },
]

function WallVisual({ position, halfSize, color = '#77766f' }: WallProps) {
  return (
    <mesh castShadow receiveShadow position={position}>
      <boxGeometry args={halfSize.map((size) => size * 2) as [number, number, number]} />
      <meshStandardMaterial color={color} roughness={0.92} />
    </mesh>
  )
}

function YardColumn({ position, height = 3.25 }: { position: [number, number, number]; height?: number }) {
  return (
    <group position={position}>
      <mesh castShadow receiveShadow position={[0, 0.22, 0]}>
        <boxGeometry args={[0.96, 0.44, 0.96]} />
        <meshStandardMaterial color="#696b67" roughness={0.88} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, height / 2 + 0.18, 0]}>
        <boxGeometry args={[0.58, height, 0.58]} />
        <meshStandardMaterial color="#8a8980" roughness={0.9} />
      </mesh>
      <mesh castShadow position={[0, height + 0.38, 0]}>
        <boxGeometry args={[0.82, 0.34, 0.82]} />
        <meshStandardMaterial color="#6f706c" roughness={0.86} />
      </mesh>
      <mesh position={[0, height + 0.4, 0.3]}>
        <boxGeometry args={[0.28, 0.035, 0.025]} />
        <meshStandardMaterial color="#c8a66c" metalness={0.26} roughness={0.6} />
      </mesh>
    </group>
  )
}

export function AcademyYard() {
  const seams = Array.from({ length: 9 }, (_, index) => (index - 4) * 2)

  return (
    <group>
      <mesh receiveShadow position={[0, -0.22, 0]}>
        <boxGeometry args={[20, 0.44, 20]} />
        <meshStandardMaterial color="#827f76" roughness={1} side={DoubleSide} />
      </mesh>
      {seams.map((offset) => (
        <group key={offset}>
          <mesh position={[offset, 0.006, 0]} receiveShadow>
            <boxGeometry args={[0.035, 0.012, 19.7]} />
            <meshStandardMaterial color="#6f6d66" roughness={1} />
          </mesh>
          <mesh position={[0, 0.007, offset]} receiveShadow>
            <boxGeometry args={[19.7, 0.012, 0.035]} />
            <meshStandardMaterial color="#6f6d66" roughness={1} />
          </mesh>
        </group>
      ))}

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.018, 0]}>
        <torusGeometry args={[4.35, 0.045, 8, 64]} />
        <meshStandardMaterial color="#b29664" metalness={0.26} roughness={0.55} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <torusGeometry args={[3.95, 0.018, 6, 64]} />
        <meshStandardMaterial color="#aaa18e" roughness={0.85} />
      </mesh>

      {WALLS.map((wall, index) => <WallVisual key={index} {...wall} />)}
      <YardColumn position={[-3.15, 0, -9.45]} />
      <YardColumn position={[3.15, 0, -9.45]} />
      <YardColumn position={[-8.95, 0, -6.1]} height={2.7} />
      <YardColumn position={[8.95, 0, -6.1]} height={2.7} />
      <YardColumn position={[-8.95, 0, 0]} height={2.7} />
      <YardColumn position={[8.95, 0, 0]} height={2.7} />
      <YardColumn position={[-8.95, 0, 6.1]} height={2.7} />
      <YardColumn position={[8.95, 0, 6.1]} height={2.7} />

      <mesh position={[-4.6, 3.4, -9.36]}>
        <boxGeometry args={[0.32, 1.1, 0.12]} />
        <meshStandardMaterial color="#824548" roughness={0.82} />
      </mesh>
      <mesh position={[4.6, 3.4, -9.36]}>
        <boxGeometry args={[0.32, 1.1, 0.12]} />
        <meshStandardMaterial color="#824548" roughness={0.82} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, -8.1]}>
        <ringGeometry args={[0.17, 0.24, 8]} />
        <meshStandardMaterial color="#b89b66" roughness={0.7} side={DoubleSide} />
      </mesh>
    </group>
  )
}

export function AcademyYardColliders() {
  return (
    <group>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[10, 0.22, 10]} position={[0, -0.24, 0]} />
      </RigidBody>
      {WALLS.map(({ position, halfSize }, index) => (
        <RigidBody key={index} type="fixed" colliders={false} position={position}>
          <CuboidCollider args={halfSize} />
        </RigidBody>
      ))}
    </group>
  )
}
