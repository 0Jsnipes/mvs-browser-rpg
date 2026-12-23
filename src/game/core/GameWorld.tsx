import { CuboidCollider, Physics, RigidBody } from '@react-three/rapier'
import { useFrame, useThree } from '@react-three/fiber'
import { Suspense, useMemo, useRef, type RefObject } from 'react'
import { Color, type Group, type Mesh } from 'three'
import type { RapierRigidBody } from '@react-three/rapier'
import { trainingDummy } from '../../content/characters/trainingDummy'
import { academyInstructor } from '../../content/characters/instructor'
import { basicMeleeAttacks } from '../../content/abilities/melee'
import { useGameStore } from '../../stores/gameStore'
import { useProgressStore } from '../../stores/progressStore'
import { TrainingDummy } from '../characters/TrainingDummy'
import { Instructor } from '../characters/Instructor'
import { PlayerCharacter } from '../characters/PlayerCharacter'
import { resolveEnemyAnimationState, resolvePlayerAnimationState } from '../characters/animationState'
import type { CharacterAnimationState } from '../characters/characterRegistry'
import { CombatEngine } from '../combat/CombatEngine'
import { angleTo, forwardAt, heading, turnTo } from './controls'
import { resetOpponent } from './resetOpponent'
import { createFollowCamera } from './followCamera'
import type { CharacterRig } from '../characters/modelScene'
import { poseFighter, animateImpact } from '../characters/motion'
import { Impact } from '../characters/Impact'
import { readCameraOrbit, readMovement, type GameInputState } from './input'
import { AcademyYard, AcademyYardColliders } from '../world/AcademyYard'
import { StoryWorld } from './StoryWorld'
import { approachHorizontalVelocity, GAMEPLAY_PACING, combatFrame } from './pacing'
import { getStoryChapter } from '../../content/story/chapters'
import { getActiveStoryMission, getActiveStoryObjective } from '../story/StoryEngine'
import { StoryEnvironment } from '../world/StoryEnvironment'
import type { StoryCombatEncounterDefinition } from '../story/types'

interface GameWorldProps {
  inputRef: RefObject<GameInputState>
}

type EnemyPhase = 'idle' | 'windup' | 'active' | 'recovery'

function StoryCombatBounds() {
  return <RigidBody type="fixed" colliders={false}>
    <CuboidCollider args={[10, 0.22, 8]} position={[0, -0.24, 0]} />
    <CuboidCollider args={[0.2, 2.4, 8]} position={[-10, 2, 0]} />
    <CuboidCollider args={[0.2, 2.4, 8]} position={[10, 2, 0]} />
    <CuboidCollider args={[10, 2.4, 0.2]} position={[0, 2, -8]} />
    <CuboidCollider args={[10, 2.4, 0.2]} position={[0, 2, 8]} />
  </RigidBody>
}

export function GameWorld({ inputRef }: GameWorldProps) {
  const developerArena = useGameStore((state) => state.developerArena)
  const story = useProgressStore((state) => state.story)
  const chapter = getStoryChapter(story.chapterId)
  const activeStoryMission = chapter ? getActiveStoryMission(chapter, story) : null
  const activeStoryObjective = chapter ? getActiveStoryObjective(chapter, story) : null
  const storyCombat = !developerArena && activeStoryMission?.activity === 'combat' && activeStoryObjective?.event.kind === 'combatCompleted'
  const storyOpponent = storyCombat ? activeStoryMission?.combatEncounter ?? trainingDummy : trainingDummy
  return developerArena || storyCombat
    ? <DeveloperArenaWorld
      key={storyCombat ? `${story.chapterId}:${activeStoryMission?.id}` : 'developer-arena'}
      inputRef={inputRef}
      storyEncounter={storyCombat}
      storyLocationId={activeStoryMission?.locationId ?? 'academy'}
      storyOpponent={storyOpponent}
    />
    : <StoryWorld inputRef={inputRef} />
}

function DeveloperArenaWorld({ inputRef, storyEncounter, storyLocationId, storyOpponent }: GameWorldProps & {
  storyEncounter: boolean
  storyLocationId: string
  storyOpponent: StoryCombatEncounterDefinition
}) {
  const playerBody = useRef<RapierRigidBody | null>(null)
  const enemyBody = useRef<RapierRigidBody | null>(null)
  const playerVisual = useRef<Group | null>(null)
  const enemyVisual = useRef<Group | null>(null)
  const obstacles = useRef<Group | null>(null)
  const playerAnimationState = useRef<CharacterAnimationState>('idle')
  const enemyAnimationState = useRef<CharacterAnimationState>('combatIdle')
  const wasGrounded = useRef(true)
  const playerRig = useRef<CharacterRig | null>(null)
  const enemyRig = useRef<CharacterRig | null>(null)
  const dodgeGlow = useRef<Mesh | null>(null)
  const enemyTelegraph = useRef<Mesh | null>(null)
  const enemyImpact = useRef<Group | null>(null)
  const playerImpact = useRef<Group | null>(null)
  const combat = useMemo(
    () => new CombatEngine(basicMeleeAttacks, { enemyMaxHealth: storyOpponent.maxHealth }),
    [storyOpponent.maxHealth],
  )
  const playerSpawnZ = storyEncounter ? 2.2 : 3.4
  const enemyBrain = useRef({ phase: 'idle' as EnemyPhase, phaseEndsAt: 0, nextAttackAt: 1500 })
  const enemyDisabled = useRef(false)
  const enemyHitUntil = useRef(0)
  const playerHitUntil = useRef(0)
  const lastHudUpdate = useRef(0)
  const lastInteractionUpdate = useRef(0)
  const lastMessageUntil = useRef(0)
  const orbit = useRef({ yaw: 0, pitch: 0.27, locked: false })
  const combatTime = useRef(0)
  const followCamera = useMemo(() => createFollowCamera(), [])
  const sunTint = useMemo(() => new Color('#ffd9a0'), [])
  const { camera } = useThree()
  const shadowSize = window.matchMedia('(pointer: coarse)').matches ? 768 : 1536
  const setEnemyIntent = useGameStore((state) => state.setEnemyIntent)
  const simulationPaused = useGameStore((state) => state.activeOverlay !== null)

  useFrame((_, elapsed) => {
    if (simulationPaused) {
      orbit.current.locked = false
      if (!storyEncounter && useGameStore.getState().activeOverlay === 'dialogue' && playerVisual.current) {
        const position = playerBody.current?.translation()
        const [x, , z] = academyInstructor.position
        if (position) playerVisual.current.rotation.y = heading(x - position.x, z - position.z, playerVisual.current.rotation.y)
      }
      return
    }
    const input = inputRef.current
    const player = playerBody.current
    const enemy = enemyBody.current
    const playerPosition = player?.translation()
    const enemyPosition = enemy?.translation()

    if (!player || !enemy || !playerPosition || !enemyPosition) return
    const { delta, velocityScale } = combatFrame(elapsed)
    combatTime.current += delta * 1000
    const now = combatTime.current

    if (!storyEncounter && now - lastInteractionUpdate.current >= 140) {
      lastInteractionUpdate.current = now
      const distance = Math.hypot(
        academyInstructor.position[0] - playerPosition.x,
        academyInstructor.position[2] - playerPosition.z,
      )
      useGameStore.getState().setInstructorInRange(distance <= academyInstructor.interactionRange)
    }
    readCameraOrbit(orbit.current, input)
    const movement = readMovement(input, orbit.current.yaw)
    const baseForward = forwardAt(orbit.current.yaw)
    const currentSnapshot = combat.getSnapshot(now)

    if (input.dodgeQueued) {
      input.dodgeQueued = false
      const direction = Math.hypot(movement.x, movement.z) > 0 ? movement : baseForward
      if (combat.requestDodge(now, direction)) {
        useGameStore.getState().setStatusMessage('EVADE • INVULNERABLE')
        lastMessageUntil.current = now + 850
      } else if (!currentSnapshot.dodgeReady) {
        useGameStore.getState().setStatusMessage('DODGE RECHARGING')
        lastMessageUntil.current = now + 600
      }
    }

    while (input.pendingAttacks.length > 0) {
      combat.requestAttack(input.pendingAttacks.shift()!, now)
    }

    const snapshot = combat.getSnapshot(now)
    const groundedBeforeJump = playerPosition.y <= 1.04 && player.linvel().y <= 0.25
    if (input.jumpQueued) {
      input.jumpQueued = false
      const velocity = player.linvel()
      if (groundedBeforeJump && snapshot.playerActionState !== 'dead') {
        player.setLinvel({ x: velocity.x, y: 6.2, z: velocity.z }, true)
      }
    }

    const grounded = playerPosition.y <= 1.04 && player.linvel().y <= 0.25
    const landing = grounded && !wasGrounded.current
    wasGrounded.current = grounded
    playerAnimationState.current = resolvePlayerAnimationState({
      actionState: snapshot.playerActionState,
      attackId: snapshot.currentAttackId,
      dodgeActive: snapshot.dodgeActive,
      dodgeReady: snapshot.dodgeReady,
      grounded,
      landing,
      verticalVelocity: player.linvel().y,
      moving: Math.hypot(movement.x, movement.z) > 0.05,
      combatEngaged: input.pointerLocked,
    })
    const dodgeDirection = snapshot.dodgeDirection
    const movementDirection = snapshot.dodgeActive ? dodgeDirection : movement
    const movementSpeed = (snapshot.dodgeActive ? GAMEPLAY_PACING.dodgeSpeed : GAMEPLAY_PACING.combatWalkSpeed) * velocityScale
    const playerVelocity = player.linvel()
    const isPlayerAlive = snapshot.playerActionState !== 'dead'
    const targetVelocity = {
      x: isPlayerAlive ? movementDirection.x * movementSpeed : 0,
      z: isPlayerAlive ? movementDirection.z * movementSpeed : 0,
    }
    const horizontalVelocity = snapshot.dodgeActive
      ? targetVelocity
      : approachHorizontalVelocity(
        { x: playerVelocity.x, z: playerVelocity.z },
        targetVelocity,
        GAMEPLAY_PACING.movementAcceleration,
        delta,
      )
    player.setLinvel({
      x: horizontalVelocity.x,
      y: playerVelocity.y,
      z: horizontalVelocity.z,
    }, true)

    if (playerVisual.current) {
      const visual = playerVisual.current
      if (isPlayerAlive) {
        const rate = snapshot.dodgeActive ? 28 : GAMEPLAY_PACING.characterTurnSpeed
        // Start a standing attack toward the reticle, including after a
        // backward dodge. Moving strikes continue to follow actual movement.
        const aim = snapshot.playerActionState === 'startup' && !movementDirection.x && !movementDirection.z
          ? baseForward : movementDirection
        visual.rotation.y = turnTo(visual.rotation.y, aim.x, aim.z, delta, rate)
      }
      poseFighter(visual, playerRig.current, {
        phase: snapshot.playerActionState,
        attack: snapshot.currentAttackId,
        moving: Math.hypot(movement.x, movement.z) > 0.05,
        airborne: !grounded,
        dodging: snapshot.dodgeActive,
        hit: now < playerHitUntil.current,
      }, now, delta)
    }
    if (dodgeGlow.current) dodgeGlow.current.visible = snapshot.dodgeActive

    const toEnemyX = enemyPosition.x - playerPosition.x
    const toEnemyZ = enemyPosition.z - playerPosition.z
    const playerEnemyDistance = Math.hypot(toEnemyX, toEnemyZ)
    if (snapshot.playerActionState === 'active' && playerEnemyDistance > 0) {
      const angle = angleTo(playerVisual.current?.rotation.y ?? 0, toEnemyX, toEnemyZ)
      const hit = combat.tryPlayerHit(playerEnemyDistance, angle, now)
      if (hit?.applied) {
        enemyHitUntil.current = now + 260
        enemyImpact.current?.position.set(
          enemyPosition.x - toEnemyX / playerEnemyDistance * 0.35,
          enemyPosition.y + 0.45,
          enemyPosition.z - toEnemyZ / playerEnemyDistance * 0.35,
        )
        useGameStore.getState().setStatusMessage(`${snapshot.currentAttackLabel ?? 'STRIKE'} • ${hit.amount} DAMAGE`)
        lastMessageUntil.current = now + 1100
      }
    }

    const afterPlayerHit = combat.getSnapshot(now)
    if (afterPlayerHit.enemyActionState === 'dead') {
      if (!enemyDisabled.current) {
        if (storyEncounter) {
          const state = useProgressStore.getState()
          const chapter = getStoryChapter(state.story.chapterId)
          const mission = chapter ? getActiveStoryMission(chapter, state.story) : null
          const objective = mission && state.story.missions[mission.id]
            ? mission.objectives[state.story.missions[mission.id].objectiveIndex]
            : undefined
          if (objective?.event.kind === 'combatCompleted') useProgressStore.getState().dispatchStoryEvent(objective.event)
        } else {
          useProgressStore.getState().dispatchQuestEvent({ kind: 'defeatEnemy', targetId: trainingDummy.id })
        }
        enemy.setLinvel({ x: 0, y: 0, z: 0 }, true)
        enemy.setEnabled(false)
        enemyDisabled.current = true
        enemyBrain.current.phase = 'idle'
        setEnemyIntent('idle')
      }
      if (enemyTelegraph.current) enemyTelegraph.current.visible = false
      enemyAnimationState.current = resolveEnemyAnimationState(afterPlayerHit.enemyActionState, 'idle', true)
      if (enemyVisual.current) {
        poseFighter(enemyVisual.current, enemyRig.current, { phase: 'dead', opponent: true, moving: false }, now, delta)
      }
    } else {
      if (enemyDisabled.current) {
        resetOpponent(enemy, enemyVisual.current, playerPosition)
        enemyDisabled.current = false
      }

      const toPlayerX = playerPosition.x - enemyPosition.x
      const toPlayerZ = playerPosition.z - enemyPosition.z
      const distance = Math.hypot(toPlayerX, toPlayerZ)
      const brain = enemyBrain.current
      const desiredStopDistance = storyOpponent.meleeRange + 0.45
      if (enemyVisual.current && distance > 0.05) {
        enemyVisual.current.rotation.y = turnTo(
          enemyVisual.current.rotation.y, toPlayerX, toPlayerZ, delta, GAMEPLAY_PACING.characterTurnSpeed,
        )
      }

      if (!input.pointerLocked) {
        brain.phase = 'idle'
        brain.phaseEndsAt = 0
        brain.nextAttackAt = now + 900
        setEnemyIntent('idle')
      }

      if (input.pointerLocked && brain.phase === 'idle' && distance <= desiredStopDistance && now >= brain.nextAttackAt) {
        brain.phase = 'windup'
        brain.phaseEndsAt = now + storyOpponent.attackWindupMs
        setEnemyIntent('windup')
      } else if (input.pointerLocked && brain.phase === 'windup' && now >= brain.phaseEndsAt) {
        brain.phase = 'active'
        brain.phaseEndsAt = now + storyOpponent.attackActiveMs
        setEnemyIntent('active')
        if (distance <= storyOpponent.meleeRange + 0.45) {
          const damage = combat.damagePlayer(storyOpponent.attackDamage, now)
          if (damage.applied) {
            playerHitUntil.current = now + 260
            playerImpact.current?.position.set(playerPosition.x, playerPosition.y + 0.5, playerPosition.z)
            if (damage.targetHealth === 0 && document.pointerLockElement) document.exitPointerLock()
            useGameStore.getState().setStatusMessage(`YOU ARE HIT • ${damage.amount} DAMAGE`)
            lastMessageUntil.current = now + 1100
          } else if (combat.getSnapshot(now).playerInvulnerable) {
            useGameStore.getState().setStatusMessage('EVADE • ATTACK AVOIDED')
            lastMessageUntil.current = now + 850
          }
        }
      } else if (input.pointerLocked && brain.phase === 'active' && now >= brain.phaseEndsAt) {
        brain.phase = 'recovery'
        brain.phaseEndsAt = now + storyOpponent.attackRecoveryMs
        setEnemyIntent('recovery')
      } else if (input.pointerLocked && brain.phase === 'recovery' && now >= brain.phaseEndsAt) {
        brain.phase = 'idle'
        brain.nextAttackAt = now + 360
        setEnemyIntent('idle')
      }

      const enemyVelocity = enemy.linvel()
      const canPursue = input.pointerLocked && brain.phase === 'idle' && distance > desiredStopDistance
      const pursuitX = canPursue && distance > 0 ? (toPlayerX / distance) * storyOpponent.pursuitSpeed : 0
      const pursuitZ = canPursue && distance > 0 ? (toPlayerZ / distance) * storyOpponent.pursuitSpeed : 0
      enemy.setLinvel({ x: pursuitX * velocityScale, y: enemyVelocity.y, z: pursuitZ * velocityScale }, true)

      if (enemyTelegraph.current) {
        const windingUp = brain.phase === 'windup'
        enemyTelegraph.current.visible = windingUp
        enemyTelegraph.current.rotation.y += delta * 0.9
        enemyTelegraph.current.scale.setScalar(windingUp ? 1.15 + Math.sin(now * 0.008) * 0.1 : 1)
      }
      enemyAnimationState.current = resolveEnemyAnimationState(afterPlayerHit.enemyActionState, brain.phase, false)
      if (enemyVisual.current) {
        poseFighter(enemyVisual.current, enemyRig.current, {
          phase: brain.phase,
          moving: canPursue,
          opponent: true,
          hit: now < enemyHitUntil.current,
        }, now, delta)
      }
    }

    if (input.resetEnemyQueued) {
      input.resetEnemyQueued = false
      combat.resetEnemy()
      enemyAnimationState.current = 'combatIdle'
      enemyBrain.current = { phase: 'idle', phaseEndsAt: 0, nextAttackAt: now + 900 }
      setEnemyIntent('idle')
      enemyDisabled.current = false
      enemyHitUntil.current = 0
      resetOpponent(enemy, enemyVisual.current, playerPosition)
      if (enemyTelegraph.current) enemyTelegraph.current.visible = false
      useGameStore.getState().setStatusMessage(storyEncounter ? `${storyOpponent.displayName.toUpperCase()} RESET` : 'TRAINING DUMMY RESET')
      lastMessageUntil.current = now + 850
    }

    if (input.resetPlayerQueued) {
      input.resetPlayerQueued = false
      combat.resetPlayer()
      playerAnimationState.current = 'idle'
      wasGrounded.current = true
      playerHitUntil.current = 0
      orbit.current.yaw = 0
      orbit.current.pitch = 0.27
      player.setTranslation({ x: 0, y: 0.98, z: playerSpawnZ }, true)
      player.setLinvel({ x: 0, y: 0, z: 0 }, true)
      if (playerVisual.current) playerVisual.current.rotation.set(0, 0, 0)
      useGameStore.getState().setStatusMessage('TRAINEE RESTORED')
      lastMessageUntil.current = now + 850
    }

    followCamera(camera, playerPosition, orbit.current.yaw, orbit.current.pitch, storyEncounter ? storyLocationId : 'yard', delta, obstacles.current)
    animateImpact(enemyImpact.current, enemyHitUntil.current - now, orbit.current.yaw)
    animateImpact(playerImpact.current, playerHitUntil.current - now, orbit.current.yaw)

    if (now >= lastMessageUntil.current && useGameStore.getState().statusMessage) {
      useGameStore.getState().setStatusMessage('')
    }
    if (now - lastHudUpdate.current >= 140) {
      lastHudUpdate.current = now
      useGameStore.getState().setCombat(combat.getSnapshot(now))
    }
  })

  return (
    <>
      <color attach="background" args={['#aeb9b4']} />
      <fog attach="fog" args={['#aeb9b4', 18, 38]} />
      <ambientLight intensity={1.6} color="#d9dfd8" />
      <hemisphereLight args={['#e4ece6', '#59615b', 1.1]} />
      <directionalLight
        castShadow
        position={[-7, 12, 5]}
        intensity={3.15}
        color={sunTint}
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-bias={-0.0002}
      />
      {storyEncounter
        ? <StoryEnvironment obstacleRef={obstacles} playerBodyRef={playerBody} locationId={storyLocationId} activeTargetId={null} />
        : <group ref={obstacles}><AcademyYard /></group>}
      <Impact effectRef={enemyImpact} color="#ffb85a" />
      <Impact effectRef={playerImpact} color="#f4465b" />
      <Suspense fallback={null}>
        <Physics gravity={[0, -9.81, 0]} colliders={false} paused={simulationPaused}>
          {storyEncounter ? <StoryCombatBounds /> : <AcademyYardColliders />}
          <PlayerCharacter
            bodyRef={playerBody}
            visualRef={playerVisual}
            rigRef={playerRig}
            dodgeGlowRef={dodgeGlow}
            animationStateRef={playerAnimationState}
            spawnPosition={[0, 0.98, playerSpawnZ]}
          />
          <TrainingDummy
            bodyRef={enemyBody}
            visualRef={enemyVisual}
            telegraphRef={enemyTelegraph}
            rigRef={enemyRig}
            animationStateRef={enemyAnimationState}
            modelId={storyOpponent.modelId}
          />
          {!storyEncounter && <Instructor playerRef={playerBody} />}
        </Physics>
      </Suspense>
    </>
  )
}
