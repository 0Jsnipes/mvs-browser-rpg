import { CuboidCollider, Physics, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { useFrame, useThree } from '@react-three/fiber'
import { Suspense, useMemo, useRef, type RefObject } from 'react'
import { Color, Vector3, type Group, type Mesh } from 'three'
import { openingChapter } from '../../content/story/openingChapter'
import { openingInteractions } from '../../content/story/openingInteractions'
import { useGameStore } from '../../stores/gameStore'
import { useProgressStore } from '../../stores/progressStore'
import { PlayerCharacter } from '../characters/PlayerCharacter'
import { getActiveStoryMission, getActiveStoryObjective } from '../story/StoryEngine'
import { cameraRelativeDirection } from './controls'
import type { GameInputState } from './input'
import { StoryEnvironment } from '../world/StoryEnvironment'

interface StoryWorldProps {
  inputRef: RefObject<GameInputState>
}

export function StoryWorld({ inputRef }: StoryWorldProps) {
  const playerBody = useRef<RapierRigidBody | null>(null)
  const playerVisual = useRef<Group | null>(null)
  const leftArm = useRef<Group | null>(null)
  const rightArm = useRef<Group | null>(null)
  const dodgeGlow = useRef<Mesh | null>(null)
  const lastInteractionUpdate = useRef(0)
  const lastZoneId = useRef<string | null>(null)
  const activeMissionId = useRef<string | null>(null)
  const cameraYaw = useRef(0)
  const cameraPitch = useRef(0.25)
  const cameraPosition = useMemo(() => new Vector3(), [])
  const cameraTarget = useMemo(() => new Vector3(), [])
  const sunlight = useMemo(() => new Color('#f2dcae'), [])
  const { camera } = useThree()
  const story = useProgressStore((state) => state.story)
  const activeMission = getActiveStoryMission(openingChapter, story)
  const activeObjective = getActiveStoryObjective(openingChapter, story)
  const simulationPaused = useGameStore((state) => state.activeOverlay !== null)
  const activeTarget = activeObjective?.event.kind === 'interact'
    ? openingInteractions.find((item) => item.locationId === activeMission?.locationId && item.kind === 'interact' && item.id === activeObjective.event.targetId)
    : activeObjective?.event.kind === 'dialogueChoice'
      ? openingInteractions.find((item) => item.locationId === activeMission?.locationId && item.kind === 'dialogue')
      : undefined

  useFrame((_, delta) => {
    const player = playerBody.current
    if (!player) return
    const currentStory = useProgressStore.getState().story
    const mission = getActiveStoryMission(openingChapter, currentStory)
    const objective = getActiveStoryObjective(openingChapter, currentStory)
    if (mission?.id !== activeMissionId.current) {
      activeMissionId.current = mission?.id ?? null
      lastZoneId.current = null
      player.setTranslation({ x: 0, y: 0.98, z: 3.4 }, true)
      player.setLinvel({ x: 0, y: 0, z: 0 }, true)
      if (playerVisual.current) playerVisual.current.rotation.set(0, 0, 0)
      useGameStore.getState().setNearbyStoryInteraction(null)
    }
    const playerPosition = player.translation()
    const input = inputRef.current
    const paused = useGameStore.getState().activeOverlay !== null
    if (paused) return

    cameraYaw.current -= input.mouseDeltaX * 0.0025
    cameraPitch.current = Math.max(0.08, Math.min(0.88, cameraPitch.current + input.mouseDeltaY * 0.0018))
    input.mouseDeltaX = 0
    input.mouseDeltaY = 0

    const movement = input.pointerLocked ? cameraRelativeDirection(input.keys, cameraYaw.current) : { x: 0, z: 0 }
    const velocity = player.linvel()
    player.setLinvel({ x: movement.x * 4.1, y: velocity.y, z: movement.z * 4.1 }, true)
    if (playerVisual.current && Math.hypot(movement.x, movement.z) > 0.05) {
      const wantedYaw = Math.atan2(-movement.x, -movement.z)
      const angleDelta = Math.atan2(Math.sin(wantedYaw - playerVisual.current.rotation.y), Math.cos(wantedYaw - playerVisual.current.rotation.y))
      playerVisual.current.rotation.y += angleDelta * Math.min(1, delta * 12)
    }

    if (performance.now() - lastInteractionUpdate.current >= 120) {
      lastInteractionUpdate.current = performance.now()
      const nearbyZone = mission && objective?.event.kind === 'enterZone'
        ? openingInteractions.find((item) => item.locationId === mission.locationId && item.kind === 'zone' && item.id === objective.event.targetId)
        : undefined
      if (nearbyZone) {
        const distance = Math.hypot(nearbyZone.position[0] - playerPosition.x, nearbyZone.position[2] - playerPosition.z)
        if (distance <= nearbyZone.radius) {
          if (lastZoneId.current !== nearbyZone.id) {
            lastZoneId.current = nearbyZone.id
            useProgressStore.getState().dispatchStoryEvent({ kind: 'enterZone', targetId: nearbyZone.id })
          }
        } else if (lastZoneId.current === nearbyZone.id) {
          lastZoneId.current = null
        }
      }

      const target = mission && objective
        ? openingInteractions.find((item) => item.locationId === mission.locationId && (
          objective.event.kind === 'interact'
            ? item.kind === 'interact' && item.id === objective.event.targetId
            : objective.event.kind === 'dialogueChoice' && item.kind === 'dialogue'
        ))
        : undefined
      if (target) {
        const distance = Math.hypot(target.position[0] - playerPosition.x, target.position[2] - playerPosition.z)
        useGameStore.getState().setNearbyStoryInteraction(distance <= target.radius ? { id: target.id, label: target.label } : null)
      } else {
        useGameStore.getState().setNearbyStoryInteraction(null)
      }
    }

    cameraTarget.set(playerPosition.x, playerPosition.y + 0.36, playerPosition.z)
    const distance = 7.2
    const pitch = cameraPitch.current
    cameraPosition.set(
      playerPosition.x + Math.sin(cameraYaw.current) * Math.cos(pitch) * distance,
      playerPosition.y + 1.2 + Math.sin(pitch) * distance,
      playerPosition.z + Math.cos(cameraYaw.current) * Math.cos(pitch) * distance,
    )
    camera.position.lerp(cameraPosition, 1 - Math.exp(-8 * delta))
    camera.lookAt(cameraTarget)
  })

  return <>
    <color attach="background" args={['#aeb9b4']} />
    <fog attach="fog" args={['#aeb9b4', 24, 48]} />
    <ambientLight intensity={1.55} color="#d9dfd8" />
    <hemisphereLight args={['#e4ece6', '#59615b', 1.1]} />
    <directionalLight castShadow position={[-7, 12, 5]} intensity={2.5} color={sunlight} shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
    {activeMission && <StoryEnvironment locationId={activeMission.locationId} activeTargetId={activeTarget?.id ?? null} />}
    <Suspense fallback={null}>
      <Physics gravity={[0, -9.81, 0]} colliders={false} paused={simulationPaused}>
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[10, 0.22, 8]} position={[0, -0.24, 0]} />
          <CuboidCollider args={[0.2, 2.4, 8]} position={[-10, 2, 0]} />
          <CuboidCollider args={[0.2, 2.4, 8]} position={[10, 2, 0]} />
          <CuboidCollider args={[10, 2.4, 0.2]} position={[0, 2, -8]} />
          <CuboidCollider args={[10, 2.4, 0.2]} position={[0, 2, 8]} />
        </RigidBody>
        <PlayerCharacter
          bodyRef={playerBody}
          visualRef={playerVisual}
          leftArmRef={leftArm}
          rightArmRef={rightArm}
          dodgeGlowRef={dodgeGlow}
        />
      </Physics>
    </Suspense>
  </>
}
