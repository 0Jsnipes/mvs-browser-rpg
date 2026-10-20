import { DoubleSide } from 'three'
import { storyInteractions } from '../../content/story/interactions'

function Floor({ color = '#c6c4b8' }: { color?: string }) {
  return <mesh receiveShadow position={[0, -0.22, 0]}><boxGeometry args={[20, 0.44, 16]} /><meshStandardMaterial color={color} roughness={0.92} side={DoubleSide} /></mesh>
}

function Wall({ position, size, color = '#d3d0c3' }: { position: [number, number, number]; size: [number, number, number]; color?: string }) {
  return <mesh castShadow receiveShadow position={position}><boxGeometry args={size} /><meshStandardMaterial color={color} roughness={0.86} /></mesh>
}

function SergeantGriff() {
  return <group position={[0, 0, -4.5]}>
    <mesh castShadow position={[-0.14, 0.36, 0]}><cylinderGeometry args={[0.11, 0.12, 0.62, 8]} /><meshStandardMaterial color="#4b5547" roughness={0.9} /></mesh>
    <mesh castShadow position={[0.14, 0.36, 0]}><cylinderGeometry args={[0.11, 0.12, 0.62, 8]} /><meshStandardMaterial color="#4b5547" roughness={0.9} /></mesh>
    <mesh castShadow position={[0, 1.03, 0]}><boxGeometry args={[0.5, 0.7, 0.28]} /><meshStandardMaterial color="#505e4d" roughness={0.86} /></mesh>
    <mesh castShadow position={[-0.34, 1.02, 0]} rotation={[0, 0, -0.12]}><cylinderGeometry args={[0.09, 0.105, 0.62, 8]} /><meshStandardMaterial color="#505e4d" roughness={0.86} /></mesh>
    <mesh castShadow position={[0.34, 1.02, 0]} rotation={[0, 0, 0.12]}><cylinderGeometry args={[0.09, 0.105, 0.62, 8]} /><meshStandardMaterial color="#505e4d" roughness={0.86} /></mesh>
    <mesh castShadow position={[0, 1.57, 0]}><sphereGeometry args={[0.19, 12, 10]} /><meshStandardMaterial color="#bb947b" roughness={0.95} /></mesh>
    <mesh castShadow position={[0, 1.7, -0.015]}><sphereGeometry args={[0.195, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.42]} /><meshStandardMaterial color="#3f3a34" roughness={0.94} /></mesh>
    <mesh castShadow position={[0, 1.22, 0.148]}><boxGeometry args={[0.07, 0.1, 0.025]} /><meshStandardMaterial color="#c6b68b" metalness={0.25} roughness={0.55} /></mesh>
  </group>
}

function ApartmentRoom() {
  return <group>
    <Floor color="#766e67" />
    <Wall position={[-9.8, 1.5, 0]} size={[0.4, 3, 16]} color="#b7aaa0" />
    <Wall position={[9.8, 1.5, 0]} size={[0.4, 3, 16]} color="#b7aaa0" />
    <Wall position={[0, 1.5, -7.8]} size={[20, 3, 0.4]} color="#c2b7ab" />
    <Wall position={[-5.6, 1.5, 7.8]} size={[8.8, 3, 0.4]} color="#c2b7ab" />
    <Wall position={[6.2, 1.5, 7.8]} size={[7.6, 3, 0.4]} color="#c2b7ab" />
    <mesh castShadow position={[-5.1, 0.08, -2.6]}><boxGeometry args={[3.7, 0.22, 3]} /><meshStandardMaterial color="#9b8d81" roughness={0.9} /></mesh>
    <mesh castShadow position={[-5.1, 0.42, -2.6]}><boxGeometry args={[3.45, 0.62, 2.75]} /><meshStandardMaterial color="#c9bcae" roughness={0.95} /></mesh>
    <mesh castShadow position={[2.1, 0.48, 0.25]}><boxGeometry args={[2.1, 0.95, 0.9]} /><meshStandardMaterial color="#614b3c" roughness={0.84} /></mesh>
    <mesh castShadow position={[2.1, 0.99, 0.25]}><boxGeometry args={[0.42, 0.12, 0.34]} /><meshStandardMaterial color="#6e302e" roughness={0.68} /></mesh>
    <mesh castShadow position={[-3.2, 0.55, 0.25]}><boxGeometry args={[1.05, 1.1, 0.85]} /><meshStandardMaterial color="#81908b" roughness={0.72} /></mesh>
    {[0, 1, 2, 3].map((index) => <mesh key={index} castShadow position={[-3.5 + index * 0.2, 0.92, 0.25]} rotation={[0, 0, index * 0.12]}>
      <cylinderGeometry args={[0.095, 0.095, 0.3, 8]} /><meshStandardMaterial color="#b6d0c6" roughness={0.35} />
    </mesh>)}
    <mesh castShadow position={[0, 1.1, -7.48]}><boxGeometry args={[1.8, 2.2, 0.12]} /><meshStandardMaterial color="#493f39" roughness={0.82} /></mesh>
    <mesh castShadow position={[0.15, 0.9, -7.38]}><boxGeometry args={[0.07, 0.07, 0.04]} /><meshStandardMaterial color="#d2b77d" metalness={0.35} /></mesh>
    <mesh position={[5.5, 1.2, -7.56]}><boxGeometry args={[5.5, 2.1, 0.08]} /><meshStandardMaterial color="#8d9c9a" roughness={0.38} /></mesh>
    <SergeantGriff />
  </group>
}

function SchoolCorridor() {
  return <group>
    <Floor color="#696d72" />
    <Wall position={[-9.8, 2, 0]} size={[0.4, 4, 16]} color="#c1c6c6" />
    <Wall position={[9.8, 2, 0]} size={[0.4, 4, 16]} color="#c1c6c6" />
    <Wall position={[0, 2, -7.8]} size={[20, 4, 0.4]} color="#bcc3c1" />
    <Wall position={[0, 2, 7.8]} size={[20, 4, 0.4]} color="#bcc3c1" />
    {[-6, -3, 0, 3, 6].map((x) => <group key={x}>
      <mesh castShadow position={[x, 1.35, -7.54]}><boxGeometry args={[1.45, 2.6, 0.16]} /><meshStandardMaterial color="#64767b" roughness={0.65} /></mesh>
      <mesh position={[x, 2.65, -7.42]}><boxGeometry args={[0.65, 0.06, 0.035]} /><meshStandardMaterial color="#b1aa94" /></mesh>
    </group>)}
    {[-5, 5].map((x) => <mesh key={x} position={[x, 2.2, 7.55]}><boxGeometry args={[3.1, 3.4, 0.06]} /><meshStandardMaterial color="#dfe4df" roughness={0.38} /></mesh>)}
    <mesh castShadow position={[0, 0.9, -0.55]}><boxGeometry args={[0.5, 1.8, 0.5]} /><meshStandardMaterial color="#3a4650" roughness={0.88} /></mesh>
    <mesh castShadow position={[0.8, 0.82, -1.05]}><boxGeometry args={[0.45, 1.64, 0.45]} /><meshStandardMaterial color="#4f594d" roughness={0.9} /></mesh>
  </group>
}

function ApartmentExterior() {
  return <group>
    <Floor color="#777c76" />
    <Wall position={[0, 3, -7.8]} size={[20, 6, 0.4]} color="#969a92" />
    <Wall position={[-7.6, 2.25, -7.55]} size={[1.5, 2, 0.12]} color="#5e676a" />
    <mesh castShadow position={[0, 1.4, -3.8]}><boxGeometry args={[4.8, 1.7, 1.9]} /><meshStandardMaterial color="#53696a" roughness={0.48} metalness={0.16} /></mesh>
    <mesh castShadow position={[0, 2.3, -3.8]}><boxGeometry args={[4.4, 0.2, 1.6]} /><meshStandardMaterial color="#323a3c" roughness={0.42} /></mesh>
    {[-1.25, 0, 1.25].map((x) => <mesh key={x} position={[x, 1.45, -2.82]}><boxGeometry args={[0.95, 0.62, 0.04]} /><meshStandardMaterial color="#a6c3bd" roughness={0.28} /></mesh>)}
    <mesh castShadow position={[3.2, 0.28, -5.7]}><cylinderGeometry args={[0.22, 0.2, 0.55, 8]} /><meshStandardMaterial color="#6e786e" roughness={0.9} /></mesh>
    <mesh castShadow position={[3.2, 0.78, -5.7]}><icosahedronGeometry args={[0.56, 1]} /><meshStandardMaterial color="#72806c" roughness={0.94} /></mesh>
  </group>
}

function BusInterior() {
  return <group>
    <Floor color="#4b5356" />
    <Wall position={[-5.6, 1.55, 0]} size={[0.24, 3.1, 16]} color="#3c484b" />
    <Wall position={[5.6, 1.55, 0]} size={[0.24, 3.1, 16]} color="#3c484b" />
    <Wall position={[0, 1.55, -7.8]} size={[11.2, 3.1, 0.24]} color="#3c484b" />
    <Wall position={[0, 1.55, 7.8]} size={[11.2, 3.1, 0.24]} color="#3c484b" />
    {[-5, -2.5, 0, 2.5, 5].map((z) => <group key={z}>
      {[-3.5, 3.5].map((x) => <group key={x} position={[x, 0, z]}>
        <mesh castShadow position={[0, 0.52, 0]}><boxGeometry args={[1.35, 1.05, 1.1]} /><meshStandardMaterial color="#536366" roughness={0.77} /></mesh>
        <mesh castShadow position={[0, 1.12, -0.28]}><boxGeometry args={[1.4, 0.22, 0.32]} /><meshStandardMaterial color="#788789" roughness={0.73} /></mesh>
      </group>)}
    </group>)}
    {[-6, -3, 0, 3, 6].map((z) => <mesh key={z} position={[-5.44, 2.15, z]}><boxGeometry args={[0.04, 1.15, 2.3]} /><meshStandardMaterial color="#aac3c1" roughness={0.25} /></mesh>)}
  </group>
}

function AcademyArrival() {
  return <group>
    <Floor color="#829078" />
    <mesh position={[0, 0.02, -1.25]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.15, 1.3, 32]} /><meshStandardMaterial color="#d7c994" roughness={0.76} /></mesh>
    {[[-6, 0.5, -7], [0, 0.7, -8], [6, 0.5, -7]].map(([x, y, z], index) => <mesh key={index} castShadow position={[x, y + 2.4, z]}>
      <boxGeometry args={[3.6, 4.8 + (index === 1 ? 1.2 : 0), 1.2]} /><meshStandardMaterial color={index === 1 ? '#94b6b4' : '#9aaca7'} metalness={0.12} roughness={0.3} transparent opacity={0.84} />
    </mesh>)}
    {[[-8, 1.1, -3], [8, 1.1, -4], [0, 1.1, 4]].map(([x, y, z], index) => <group key={index} position={[x, y, z]}>
      <mesh castShadow><boxGeometry args={[0.45, 1.5, 0.3]} /><meshStandardMaterial color="#39464a" roughness={0.78} /></mesh>
      <mesh castShadow position={[0, 0.95, 0]}><icosahedronGeometry args={[0.28, 0]} /><meshStandardMaterial color="#9e8069" roughness={0.88} /></mesh>
    </group>)}
  </group>
}

export function StoryEnvironment({ locationId, activeTargetId }: { locationId: string; activeTargetId: string | null }) {
  const activeTarget = storyInteractions.find((interaction) => interaction.locationId === locationId && interaction.id === activeTargetId)
  return <>
    {locationId === 'school-corridor' && <SchoolCorridor />}
    {locationId === 'apartment' && <ApartmentRoom />}
    {locationId === 'apartment-exterior' && <ApartmentExterior />}
    {locationId === 'bus' && <BusInterior />}
    {locationId === 'academy' && <AcademyArrival />}
    {activeTarget && <mesh position={[activeTarget.position[0], 0.018, activeTarget.position[2]]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[activeTarget.radius * 0.72, activeTarget.radius * 0.82, 32]} />
      <meshBasicMaterial color={activeTarget.kind === 'zone' ? '#d7c994' : '#a5d8cc'} transparent opacity={0.74} />
    </mesh>}
  </>
}
