import { AdditiveBlending, DoubleSide, type Group } from 'three'
import type { RefObject } from 'react'

interface ImpactProps {
  effectRef: RefObject<Group | null>
  color: string
}

export function Impact({ effectRef, color }: ImpactProps) {
  return <group ref={effectRef} visible={false}>
    <mesh>
      <ringGeometry args={[0.53, 0.58, 32]} />
      <meshBasicMaterial color={color} transparent opacity={0.78} depthWrite={false} side={DoubleSide} blending={AdditiveBlending} />
    </mesh>
    {Array.from({ length: 9 }, (_, i) => (
      <group key={i} rotation={[0, 0, i * Math.PI * 2 / 9]}>
        <mesh position={[0, 0.57, 0]} scale={[0.04, i % 2 ? 0.46 : 0.25, 0.04]}>
          <octahedronGeometry args={[1]} />
          <meshBasicMaterial color={i % 2 ? color : '#fff7dd'} transparent opacity={0.88} depthWrite={false} blending={AdditiveBlending} />
        </mesh>
      </group>
    ))}
  </group>
}
