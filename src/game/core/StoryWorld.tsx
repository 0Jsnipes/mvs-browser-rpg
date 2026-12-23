import { CuboidCollider, Physics, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { useFrame, useThree } from '@react-three/fiber'
import { Suspense, useMemo, useRef, type RefObject } from 'react'
import { Color, Raycaster, Vector3, type Group, type Mesh, type Object3D } from 'three'
import { getStoryChapter, storyChapters } from '../../content/story/chapters'
import { storyInteractions } from '../../content/story/interactions'
import { useGameStore } from '../../stores/gameStore'
import { useProgressStore } from '../../stores/progressStore'
import { PlayerCharacter } from '../characters/PlayerCharacter'
import { shortestYawDelta, yawForDirection } from '../characters/orientation'
import type { CharacterAnimationState } from '../characters/characterRegistry'
import { resolveCameraPosition } from './cameraCollision'
import { getActiveStoryMission, getActiveStoryObjective, getStoryTimedObjectives } from '../story/StoryEngine'
import { cameraRelativeDirection } from './controls'
import { approachHorizontalVelocity, GAMEPLAY_PACING } from './pacing'
import type { GameInputState } from './input'
import { StoryEnvironment } from '../world/StoryEnvironment'
import type { StoryObjectiveDefinition } from '../story/types'

function resolveObjectiveInteraction(locationId: string | undefined, objective: StoryObjectiveDefinition | null | undefined) {
  if (!locationId || !objective) return undefined
  return storyInteractions.find((item) => {
    if (item.locationId !== locationId) return false
    if (objective.event.kind === 'interact') return item.kind === 'interact' && item.id === objective.event.targetId
    if (objective.event.kind === 'dialogueChoice') return item.kind === 'dialogue' && item.eventTargetId === objective.event.targetId
    if (objective.event.kind === 'enterZone') return item.kind === 'zone' && item.id === objective.event.targetId
    return false
  })
}

const storyTimedObjectives = storyChapters.flatMap(getStoryTimedObjectives)

interface StoryWorldProps {
  inputRef: RefObject<GameInputState>
}

export function StoryWorld({ inputRef }: StoryWorldProps) {
  const playerBody = useRef<RapierRigidBody | null>(null)
  const playerVisual = useRef<Group | null>(null)
  const playerAnimationState = useRef<CharacterAnimationState>('idle')
  const leftArm = useRef<Object3D | null>(null)
  const rightArm = useRef<Object3D | null>(null)
  const leftLeg = useRef<Object3D | null>(null)
  const rightLeg = useRef<Object3D | null>(null)
  const dodgeGlow = useRef<Mesh | null>(null)
  const lastInteractionUpdate = useRef(0)
  const lastZoneId = useRef<string | null>(null)
  const activeMissionId = useRef<string | null>(null)
  const cameraYaw = useRef(0)
  const cameraPitch = useRef(0.25)
  const cameraPosition = useMemo(() => new Vector3(), [])
  const cameraTarget = useMemo(() => new Vector3(), [])
  const cameraDirection = useMemo(() => new Vector3(), [])
  const cameraRaycaster = useMemo(() => new Raycaster(), [])
  const sunlight = useMemo(() => new Color('#f2dcae'), [])
  const { camera, scene } = useThree()
  const story = useProgressStore((state) => state.story)
  const chapter = getStoryChapter(story.chapterId)
  const activeMission = chapter ? getActiveStoryMission(chapter, story) : null
  const activeLocationId = activeMission?.locationId ?? chapter?.missions.at(-1)?.locationId ?? 'academy'
  const activeObjective = chapter ? getActiveStoryObjective(chapter, story) : null
  const simulationPaused = useGameStore((state) => state.activeOverlay !== null)
  const activeTarget = resolveObjectiveInteraction(activeMission?.locationId, activeObjective)

  useFrame((_, delta) => {
    const player = playerBody.current
    if (!player) return
    const currentStory = useProgressStore.getState().story
    const currentChapter = getStoryChapter(currentStory.chapterId)
    const mission = currentChapter ? getActiveStoryMission(currentChapter, currentStory) : null
    const objective = currentChapter ? getActiveStoryObjective(currentChapter, currentStory) : null
    const missionKey = mission && currentChapter ? `${currentChapter.id}:${mission.id}` : null
    if (missionKey !== activeMissionId.current) {
      activeMissionId.current = missionKey
      lastZoneId.current = null
      player.setTranslation({ x: 0, y: 0.98, z: 2.2 }, true)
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
    playerAnimationState.current = Math.hypot(movement.x, movement.z) > 0.05 ? 'walk' : 'idle'
    const velocity = player.linvel()
    const horizontalVelocity = approachHorizontalVelocity(
      { x: velocity.x, z: velocity.z },
      { x: movement.x * GAMEPLAY_PACING.storyWalkSpeed, z: movement.z * GAMEPLAY_PACING.storyWalkSpeed },
      GAMEPLAY_PACING.movementAcceleration,
      delta,
    )
    player.setLinvel({
      x: horizontalVelocity.x,
      y: velocity.y,
      z: horizontalVelocity.z,
    }, true)
    if (playerVisual.current && Math.hypot(movement.x, movement.z) > 0.05) {
      const currentYaw = playerVisual.current.rotation.y
      const wantedYaw = yawForDirection(movement, currentYaw)
      const angleDelta = shortestYawDelta(currentYaw, wantedYaw)
      playerVisual.current.rotation.y += angleDelta * Math.min(1, delta * GAMEPLAY_PACING.characterTurnSpeed)
    }
    const walking = Math.hypot(movement.x, movement.z) > 0.05
    const stride = walking ? Math.sin(performance.now() * 0.007) * 0.34 : 0
    if (leftLeg.current) leftLeg.current.rotation.x += (stride - leftLeg.current.rotation.x) * Math.min(1, delta * GAMEPLAY_PACING.armFollowSpeed)
    if (rightLeg.current) rightLeg.current.rotation.x += (-stride - rightLeg.current.rotation.x) * Math.min(1, delta * GAMEPLAY_PACING.armFollowSpeed)
    if (leftArm.current) leftArm.current.rotation.x += (-stride * 0.45 - leftArm.current.rotation.x) * Math.min(1, delta * GAMEPLAY_PACING.armFollowSpeed)
    if (rightArm.current) rightArm.current.rotation.x += (stride * 0.45 - rightArm.current.rotation.x) * Math.min(1, delta * GAMEPLAY_PACING.armFollowSpeed)
    if (playerVisual.current) playerVisual.current.position.y = -0.92 + (walking ? Math.max(0, Math.sin(performance.now() * 0.014)) * 0.025 : 0)

    if (performance.now() - lastInteractionUpdate.current >= 120) {
      lastInteractionUpdate.current = performance.now()
      if (currentChapter) {
        for (const [id, timer] of Object.entries(currentStory.timedObjectives)) {
          const definition = storyTimedObjectives.find((item) => item.id === id)
          if (definition && !timer.completed && Date.now() >= timer.startedAt + definition.durationMs) {
            useProgressStore.getState().dispatchStoryEvent({ kind: 'timerElapsed', targetId: id })
            break
          }
        }
      }
      const nearbyZone = mission && objective?.event.kind === 'enterZone'
        ? storyInteractions.find((item) => item.locationId === mission.locationId && item.kind === 'zone' && item.id === objective.event.targetId)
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

      const target = resolveObjectiveInteraction(mission?.locationId, objective)
      if (target) {
        const distance = Math.hypot(target.position[0] - playerPosition.x, target.position[2] - playerPosition.z)
        useGameStore.getState().setNearbyStoryInteraction(target.kind !== 'zone' && distance <= target.radius ? { id: target.id, label: target.label } : null)
      } else {
        useGameStore.getState().setNearbyStoryInteraction(null)
      }
    }

    cameraTarget.set(playerPosition.x, playerPosition.y + 0.36, playerPosition.z)
    // Story interiors are bounded at z ~= 8; keep the third-person camera
    // inside those rooms when a mission resets the player at z = 2.2.
    const distance = 5.2
    const pitch = cameraPitch.current
    cameraPosition.set(
      playerPosition.x + Math.sin(cameraYaw.current) * Math.cos(pitch) * distance,
      playerPosition.y + 1.2 + Math.sin(pitch) * distance,
      playerPosition.z + Math.cos(cameraYaw.current) * Math.cos(pitch) * distance,
    )
    resolveCameraPosition(
      cameraTarget,
      cameraPosition,
      cameraRaycaster,
      scene.children,
      playerVisual.current ? [playerVisual.current] : [],
      0.32,
      0.48,
      cameraDirection,
    )
    const cameraBlend = 1 - Math.exp(-GAMEPLAY_PACING.cameraFollowSpeed * delta)
    const cameraDistanceFromPlayer = cameraTarget.distanceTo(camera.position)
    const wantedCameraDistance = cameraTarget.distanceTo(cameraPosition)
    const followBlend = wantedCameraDistance < cameraDistanceFromPlayer ? Math.min(1, cameraBlend * 2) : cameraBlend
    camera.position.lerp(cameraPosition, followBlend)
    camera.lookAt(cameraTarget)
  })

  return <>
    <color attach="background" args={['#aeb9b4']} />
    <fog attach="fog" args={['#aeb9b4', 24, 48]} />
    <ambientLight intensity={1.55} color="#d9dfd8" />
    <hemisphereLight args={['#e4ece6', '#59615b', 1.1]} />
    <directionalLight castShadow position={[-7, 12, 5]} intensity={2.5} color={sunlight} shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
    <StoryEnvironment locationId={activeLocationId} activeTargetId={activeTarget?.id ?? null} playerBodyRef={playerBody} />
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
          leftLegRef={leftLeg}
          rightLegRef={rightLeg}
          dodgeGlowRef={dodgeGlow}
          animationStateRef={playerAnimationState}
          spawnPosition={[0, 0.98, 2.2]}
        />
      </Physics>
    </Suspense>
  </>
}
