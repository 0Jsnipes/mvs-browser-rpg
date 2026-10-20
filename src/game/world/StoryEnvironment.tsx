import { DoubleSide } from 'three'
import type { RefObject } from 'react'
import type { RapierRigidBody } from '@react-three/rapier'
import { storyInteractions } from '../../content/story/interactions'
import { StoryActor } from '../characters/StoryActor'

function Floor({ color = '#c6c4b8' }: { color?: string }) {
  return <mesh receiveShadow position={[0, -0.22, 0]}><boxGeometry args={[20, 0.44, 16]} /><meshStandardMaterial color={color} roughness={0.92} side={DoubleSide} /></mesh>
}

function Wall({ position, size, color = '#d3d0c3' }: { position: [number, number, number]; size: [number, number, number]; color?: string }) {
  return <mesh castShadow receiveShadow position={position}><boxGeometry args={size} /><meshStandardMaterial color={color} roughness={0.86} /></mesh>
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

function AcademyTestingHall() {
  return <group>
    <Floor color="#777f7b" />
    <Wall position={[-9.8, 2.8, 0]} size={[0.4, 5.6, 16]} color="#c4cfca" />
    <Wall position={[9.8, 2.8, 0]} size={[0.4, 5.6, 16]} color="#c4cfca" />
    <Wall position={[0, 2.8, -7.8]} size={[20, 5.6, 0.4]} color="#aebdb7" />
    {[[-6, 0, -6], [6, 0, -6], [-6, 0, 5], [6, 0, 5]].map(([x, y, z], index) => <group key={index} position={[x, y, z]}>
      <mesh castShadow position={[0, 2.2, 0]}><cylinderGeometry args={[0.42, 0.56, 4.4, 8]} /><meshStandardMaterial color="#84948e" roughness={0.72} /></mesh>
      <mesh castShadow position={[0, 4.5, 0]}><cylinderGeometry args={[0.66, 0.58, 0.24, 8]} /><meshStandardMaterial color="#d5c397" roughness={0.62} /></mesh>
    </group>)}
    <mesh position={[0, 0.025, -1.4]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.45, 1.56, 48]} /><meshStandardMaterial color="#d1b37a" metalness={0.2} roughness={0.56} /></mesh>
    <mesh castShadow position={[0, 1.3, -7.48]}><boxGeometry args={[3.4, 2.4, 0.2]} /><meshStandardMaterial color="#465457" metalness={0.12} roughness={0.58} /></mesh>
    <mesh position={[0, 1.35, -7.34]}><boxGeometry args={[2.6, 1.2, 0.04]} /><meshStandardMaterial color="#9ab6ae" emissive="#3c7771" emissiveIntensity={0.28} roughness={0.36} /></mesh>
  </group>
}

function AcademyTrainingGround() {
  return <group>
    <Floor color="#78806b" />
    {[-7, 7].map((x) => <mesh key={x} castShadow position={[x, 1.1, -4.5]}><boxGeometry args={[0.4, 2.2, 5.5]} /><meshStandardMaterial color="#6a7163" roughness={0.94} /></mesh>)}
    {[-6, -2, 2, 6].map((z, index) => <mesh key={z} castShadow position={[-8.4, 0.75, z]}><boxGeometry args={[2.6, 1.5 + (index % 2) * 0.4, 1.1]} /><meshStandardMaterial color="#8a8979" roughness={0.91} /></mesh>)}
    <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[3.1, 3.2, 48]} /><meshStandardMaterial color="#d0c08c" roughness={0.72} /></mesh>
    <mesh position={[0, 0.022, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[4.5, 4.55, 48]} /><meshStandardMaterial color="#555e51" roughness={0.82} /></mesh>
  </group>
}

function CaladiDesert() {
  return <group>
    <Floor color="#bf8e58" />
    {[[-6, 0.15, -5], [6, 0.25, -6.5], [-8, 0.2, 1.5], [7, 0.3, 4.5], [3.6, 0.15, -3.5]].map(([x, y, z], index) => <mesh key={index} castShadow receiveShadow position={[x, y, z]} rotation={[0.1 * index, 0.3 * index, 0]}>
      <icosahedronGeometry args={[0.85 + (index % 2) * 0.45, 0]} /><meshStandardMaterial color={index % 2 ? '#916b48' : '#a8794d'} roughness={1} flatShading />
    </mesh>)}
    <mesh castShadow position={[-2.7, 0.42, -2.2]}><cylinderGeometry args={[0.62, 0.68, 0.84, 12]} /><meshStandardMaterial color="#77766b" roughness={0.92} /></mesh>
    <mesh position={[-2.7, 0.86, -2.2]}><cylinderGeometry args={[0.45, 0.45, 0.06, 16]} /><meshStandardMaterial color="#3b4848" roughness={0.3} metalness={0.22} /></mesh>
    <mesh castShadow position={[0, 0.7, -7.45]}><boxGeometry args={[18, 1.4, 1]} /><meshStandardMaterial color="#9e855f" roughness={0.96} /></mesh>
    <mesh position={[0, 5.2, -4]}><sphereGeometry args={[1.1, 12, 8]} /><meshBasicMaterial color="#f2cf83" /></mesh>
  </group>
}

function FrontierOutpost() {
  return <group>
    <Floor color="#a08360" />
    <Wall position={[0, 1.7, -7.8]} size={[18, 3.4, 0.4]} color="#746d60" />
    {[-7, -3, 3, 7].map((x) => <group key={x} position={[x, 0, -5.8]}>
      <mesh castShadow position={[0, 1.5, 0]}><boxGeometry args={[2.1, 3, 1.2]} /><meshStandardMaterial color="#756e60" roughness={0.9} /></mesh>
      <mesh castShadow position={[0, 3.25, 0]}><boxGeometry args={[2.55, 0.42, 1.5]} /><meshStandardMaterial color="#41494a" roughness={0.78} /></mesh>
    </group>)}
    {[-1.9, 0, 1.9].map((x) => <mesh key={x} castShadow position={[x, 0.46, 1.8]}><boxGeometry args={[1.55, 0.92, 0.7]} /><meshStandardMaterial color="#66513d" roughness={0.96} /></mesh>)}
    <mesh position={[0, 0.02, -2.6]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[2, 2.1, 32]} /><meshStandardMaterial color="#d4b376" roughness={0.7} /></mesh>
  </group>
}

function VampireHall() {
  return <group>
    <Floor color="#46434a" />
    <Wall position={[-9.8, 3.2, 0]} size={[0.4, 6.4, 16]} color="#655760" />
    <Wall position={[9.8, 3.2, 0]} size={[0.4, 6.4, 16]} color="#655760" />
    <Wall position={[0, 3.2, -7.8]} size={[20, 6.4, 0.4]} color="#544950" />
    {[-6, -2, 2, 6].map((x) => <group key={x} position={[x, 0, -6.3]}>
      <mesh castShadow position={[0, 2.2, 0]}><cylinderGeometry args={[0.36, 0.5, 4.4, 8]} /><meshStandardMaterial color="#81717a" roughness={0.68} /></mesh>
      <mesh castShadow position={[0, 4.55, 0]}><cylinderGeometry args={[0.62, 0.52, 0.3, 8]} /><meshStandardMaterial color="#bc9d75" roughness={0.56} metalness={0.18} /></mesh>
    </group>)}
    <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[3.3, 3.38, 48]} /><meshStandardMaterial color="#955f72" emissive="#4e2038" emissiveIntensity={0.32} /></mesh>
    <mesh castShadow position={[0, 2.4, -7.5]}><boxGeometry args={[2.8, 4.8, 0.25]} /><meshStandardMaterial color="#382f38" roughness={0.74} /></mesh>
  </group>
}

function WarRoom() {
  return <group>
    <Floor color="#464e50" />
    <Wall position={[-9.8, 2.6, 0]} size={[0.4, 5.2, 16]} color="#75807e" />
    <Wall position={[9.8, 2.6, 0]} size={[0.4, 5.2, 16]} color="#75807e" />
    <Wall position={[0, 2.6, -7.8]} size={[20, 5.2, 0.4]} color="#606d6c" />
    <mesh castShadow position={[0, 1.45, -7.45]}><boxGeometry args={[7.2, 2.6, 0.24]} /><meshStandardMaterial color="#202a2d" metalness={0.22} roughness={0.48} /></mesh>
    <mesh position={[0, 1.55, -7.28]}><boxGeometry args={[6.1, 1.55, 0.05]} /><meshStandardMaterial color="#6d9d9a" emissive="#315e5c" emissiveIntensity={0.62} roughness={0.32} /></mesh>
    {[-4, 4].map((x) => <mesh key={x} castShadow position={[x, 0.52, -1.2]}><boxGeometry args={[3.2, 1.04, 1.2]} /><meshStandardMaterial color="#303a3e" metalness={0.24} roughness={0.58} /></mesh>)}
    <mesh position={[0, 0.024, 1.8]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[2.4, 2.5, 32]} /><meshStandardMaterial color="#bc9d75" roughness={0.64} /></mesh>
  </group>
}

function DalkiFront() {
  return <group>
    <Floor color="#77726a" />
    <Wall position={[-9.4, 1.3, -0.2]} size={[1.2, 2.6, 9]} color="#77756e" />
    <mesh castShadow position={[8.4, 1.5, -6.7]} rotation={[0, 0, -0.42]}><boxGeometry args={[3.6, 2.2, 1.25]} /><meshStandardMaterial color="#5e625f" roughness={1} /></mesh>
    <mesh castShadow position={[-4.3, 0.68, 1.5]} rotation={[0.03, 0.1, 0.08]}><boxGeometry args={[3.7, 1.36, 1.1]} /><meshStandardMaterial color="#555d5b" roughness={0.96} /></mesh>
    {[-7, -2, 3, 7].map((x, index) => <mesh key={x} castShadow position={[x, 0.58, -6.2 + (index % 2) * 1.8]}><icosahedronGeometry args={[0.85, 0]} /><meshStandardMaterial color="#67645e" roughness={1} flatShading /></mesh>)}
    <mesh position={[0, 0.022, 0.4]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[4.1, 4.16, 32]} /><meshStandardMaterial color="#a68161" roughness={0.82} /></mesh>
  </group>
}

export function StoryEnvironment({ locationId, activeTargetId, playerBodyRef }: {
  locationId: string
  activeTargetId: string | null
  playerBodyRef?: RefObject<RapierRigidBody | null>
}) {
  const activeTarget = storyInteractions.find((interaction) => interaction.locationId === locationId && interaction.id === activeTargetId)
  const visibleCharacters = storyInteractions.filter((interaction) => interaction.locationId === locationId && interaction.characterId)
  return <>
    {locationId === 'school-corridor' && <SchoolCorridor />}
    {locationId === 'apartment' && <ApartmentRoom />}
    {locationId === 'apartment-exterior' && <ApartmentExterior />}
    {locationId === 'bus' && <BusInterior />}
    {locationId === 'academy' && <AcademyArrival />}
    {locationId === 'academy-testing' && <AcademyTestingHall />}
    {locationId === 'academy-training-ground' && <AcademyTrainingGround />}
    {locationId === 'caladi-desert' && <CaladiDesert />}
    {locationId === 'frontier-outpost' && <FrontierOutpost />}
    {locationId === 'vampire-hall' && <VampireHall />}
    {locationId === 'war-room' && <WarRoom />}
    {locationId === 'dalki-front' && <DalkiFront />}
    {visibleCharacters.map((interaction) => <StoryActor
      key={interaction.id}
      character={interaction.characterId!}
      position={interaction.position}
      isInteractionTarget={activeTargetId === interaction.id}
      interactionRange={interaction.radius}
      playerBodyRef={playerBodyRef}
    />)}
    {activeTarget && <mesh position={[activeTarget.position[0], 0.018, activeTarget.position[2]]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[activeTarget.radius * 0.72, activeTarget.radius * 0.82, 32]} />
      <meshBasicMaterial color={activeTarget.kind === 'zone' ? '#d7c994' : '#a5d8cc'} transparent opacity={0.74} />
    </mesh>}
  </>
}
