import {
  Suspense,
  useEffect,
  useRef,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { Canvas } from '@react-three/fiber'
import { PCFShadowMap } from 'three'
import { GameHud } from './components/hud/GameHud'
import { DialoguePanel, VampireSystem } from './components/hud/VampireSystem'
import { StoryCutscenePanel } from './components/hud/StoryCutscenePanel'
import {
  instructorActiveQuestDialogue,
  instructorCompleteDialogue,
  instructorDialogue,
  instructorPostQuestDialogue,
} from './content/dialogue/instructor'
import { storyDialogues } from './content/dialogue/storyDialogues'
import { getStoryChapter } from './content/story/chapters'
import { openingChapter } from './content/story/openingChapter'
import { storyCutscenes } from './content/story/cutscenes'
import { storyInteractions } from './content/story/interactions'
import { resolveStoryDialogueChoice } from './game/dialogue/storyDialogue'
import { getActiveStoryObjective } from './game/story/StoryEngine'
import { GameWorld } from './game/core/GameWorld'
import { createGameInput, type GameInputState } from './game/core/input'
import type { AttackInput } from './game/combat/types'
import { useGameStore } from './stores/gameStore'
import { useProgressStore } from './stores/progressStore'
import './App.css'

function App() {
  const shellRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<GameInputState>(createGameInput())
  const lockRequestPending = useRef(false)
  const tabToggleDown = useRef(false)

  useEffect(() => {
    const shell = shellRef.current
    const canvas = shell?.querySelector('canvas')
    if (!shell || !canvas) return

    const onPointerLockChange = () => {
      const locked = document.pointerLockElement === canvas
      lockRequestPending.current = false
      inputRef.current.pointerLocked = locked
      if (!locked) {
        inputRef.current.keys = { forward: false, backward: false, left: false, right: false }
        inputRef.current.pendingAttacks.length = 0
      }
      useGameStore.getState().setPointerLocked(locked)
    }
    const onMouseMove = (event: MouseEvent) => {
      if (document.pointerLockElement !== canvas) return
      inputRef.current.mouseDeltaX += event.movementX
      inputRef.current.mouseDeltaY += event.movementY
    }
    const onMouseDown = (event: MouseEvent) => {
      if (document.pointerLockElement !== canvas) return
      let attack: AttackInput | null = null
      if (event.button === 0) attack = 'light'
      if (event.button === 2) attack = 'heavy'
      if (attack) {
        event.preventDefault()
        inputRef.current.pendingAttacks.push(attack)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      const store = useGameStore.getState()
      if (event.code === 'Tab' && store.activeOverlay !== 'dialogue') {
        if (tabToggleDown.current) return
        tabToggleDown.current = true
        if (store.activeOverlay === null) {
          event.preventDefault()
          store.setActiveOverlay('system')
          if (document.pointerLockElement === canvas) document.exitPointerLock()
          return
        }
        if (store.activeOverlay === 'system') {
          event.preventDefault()
          store.setActiveOverlay(null)
          return
        }
      }
      if (event.code === 'Escape' && store.activeOverlay) {
        event.preventDefault()
        store.setActiveOverlay(null)
        return
      }
      if (store.activeOverlay) return
      if (event.code === 'KeyE' && !event.repeat && store.pointerLocked && !store.developerArena && store.nearbyStoryInteraction) {
        event.preventDefault()
        const interaction = storyInteractions.find((item) => item.id === store.nearbyStoryInteraction?.id)
        const graph = interaction?.dialogueId ? storyDialogues[interaction.dialogueId] : undefined
        if (interaction?.kind === 'dialogue' && graph) {
          store.setStoryDialogue({ graphId: graph.id, nodeId: graph.startNodeId })
          store.setActiveOverlay('dialogue')
        } else {
          useProgressStore.getState().dispatchStoryEvent({ kind: 'interact', targetId: store.nearbyStoryInteraction.id })
        }
        if (document.pointerLockElement === canvas) document.exitPointerLock()
        return
      }
      if (event.code === 'KeyE' && !event.repeat && store.pointerLocked && store.developerArena && store.instructorInRange) {
        event.preventDefault()
        store.setActiveOverlay('dialogue')
        if (document.pointerLockElement === canvas) document.exitPointerLock()
        return
      }
      if (event.code === 'Backquote' && !event.repeat) {
        store.setDeveloperArena(!store.developerArena)
        return
      }
      if (document.pointerLockElement !== canvas) return

      const keys = inputRef.current.keys
      if (['KeyW', 'ArrowUp'].includes(event.code)) keys.forward = true
      if (['KeyS', 'ArrowDown'].includes(event.code)) keys.backward = true
      if (['KeyA', 'ArrowLeft'].includes(event.code)) keys.left = true
      if (['KeyD', 'ArrowRight'].includes(event.code)) keys.right = true
      if (event.code === 'Space' && !event.repeat) inputRef.current.jumpQueued = true
      if ((event.code === 'ShiftLeft' || event.code === 'ShiftRight') && !event.repeat) inputRef.current.dodgeQueued = true
      if (event.code === 'KeyR' && !event.repeat) inputRef.current.resetEnemyQueued = true
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyR'].includes(event.code)) {
        event.preventDefault()
      }
    }
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'Tab') {
        tabToggleDown.current = false
        return
      }
      if (useGameStore.getState().activeOverlay) return
      const keys = inputRef.current.keys
      if (['KeyW', 'ArrowUp'].includes(event.code)) keys.forward = false
      if (['KeyS', 'ArrowDown'].includes(event.code)) keys.backward = false
      if (['KeyA', 'ArrowLeft'].includes(event.code)) keys.left = false
      if (['KeyD', 'ArrowRight'].includes(event.code)) keys.right = false
    }
    const onContextMenu = (event: MouseEvent) => event.preventDefault()

    document.addEventListener('pointerlockchange', onPointerLockChange)
    document.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mousedown', onMouseDown)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    shell.addEventListener('contextmenu', onContextMenu)

    return () => {
      document.removeEventListener('pointerlockchange', onPointerLockChange)
      document.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      shell.removeEventListener('contextmenu', onContextMenu)
      if (document.pointerLockElement === canvas) document.exitPointerLock()
    }
  }, [])

  const activateGame = () => {
    const canvas = shellRef.current?.querySelector('canvas')
    if (!canvas || document.pointerLockElement === canvas || lockRequestPending.current) return
    lockRequestPending.current = true
    const request = canvas.requestPointerLock()
    void request?.catch(() => { lockRequestPending.current = false })
    window.setTimeout(() => {
      if (document.pointerLockElement !== canvas) lockRequestPending.current = false
    }, 300)
  }

  const activateFromSurface = (event: ReactMouseEvent<HTMLElement> | ReactPointerEvent<HTMLElement>) => {
    const target = event.target as HTMLElement
    if (!target.closest('[data-ui]')) activateGame()
  }

  const activeOverlay = useGameStore((state) => state.activeOverlay)
  const setActiveOverlay = useGameStore((state) => state.setActiveOverlay)
  const developerArena = useGameStore((state) => state.developerArena)
  const activeStoryDialogue = useGameStore((state) => state.activeStoryDialogue)
  const setStoryDialogue = useGameStore((state) => state.setStoryDialogue)
  const progress = useProgressStore((state) => state.developerArena.quests)
  const story = useProgressStore((state) => state.story)
  const storyChapter = getStoryChapter(story.chapterId) ?? openingChapter
  const storyObjective = getActiveStoryObjective(storyChapter, story)
  const requestedCutsceneId = storyObjective?.event.kind === 'cutsceneCompleted' ? storyObjective.event.targetId : null

  useEffect(() => {
    if (developerArena || activeOverlay !== null || !requestedCutsceneId) return
    const cutscene = storyCutscenes.find((item) => item.id === requestedCutsceneId)
    if (!cutscene) return
    if (document.pointerLockElement) document.exitPointerLock()
    setActiveOverlay('cutscene')
  }, [activeOverlay, developerArena, requestedCutsceneId, setActiveOverlay, story.chapterId, story.missionId, story.missions])

  const instructorDialogueState = progress['academy-training-review']?.status === 'completed'
    ? instructorCompleteDialogue
    : progress['academy-combat-training']?.status === 'completed'
      ? instructorPostQuestDialogue
      : progress['academy-combat-training']?.status === 'active'
        ? instructorActiveQuestDialogue
        : instructorDialogue

  const handleDialogueChoice = (choice: { action: string; questId?: string }) => {
    if (choice.action === 'acceptQuest' && choice.questId) {
      const accepted = useProgressStore.getState().startQuest(choice.questId)
      if (accepted && choice.questId === 'academy-training-review') {
        useProgressStore.getState().dispatchQuestEvent({ kind: 'talkToNpc', targetId: 'academy-instructor' })
      }
    }
    setActiveOverlay(null)
  }

  const storyDialogueGraph = activeStoryDialogue ? storyDialogues[activeStoryDialogue.graphId] : undefined
  const storyDialogueNode = storyDialogueGraph?.nodes[activeStoryDialogue?.nodeId ?? ''] ?? null
  const storyDialogue = storyDialogueNode ? {
    id: `${storyDialogueGraph?.id ?? 'story-dialogue'}-${storyDialogueNode.id}`,
    speaker: storyDialogueNode.speaker,
    portraitLabel: storyDialogueNode.portraitLabel,
    text: storyDialogueNode.text,
    choices: storyDialogueNode.choices.map((choice) => ({ id: choice.id, label: choice.label, action: 'close' as const })),
  } : null

  const handleStoryDialogueChoice = (choiceId: string) => {
    const current = useGameStore.getState().activeStoryDialogue
    const graph = current ? storyDialogues[current.graphId] : undefined
    if (!current || !graph) return
    const result = resolveStoryDialogueChoice(graph, current.nodeId, choiceId)
    if (result.event) useProgressStore.getState().dispatchStoryEvent(result.event)
    if (result.closed || result.nodeId === null) {
      setStoryDialogue(null)
      setActiveOverlay(null)
    } else {
      setStoryDialogue({ graphId: current.graphId, nodeId: result.nodeId })
    }
  }

  const completeCutscene = () => {
    if (requestedCutsceneId) useProgressStore.getState().dispatchStoryEvent({ kind: 'cutsceneCompleted', targetId: requestedCutsceneId })
    setActiveOverlay(null)
  }

  return (
    <main
      className="game-shell"
      ref={shellRef}
      onPointerDown={activateFromSurface}
      onClick={activateFromSurface}
      aria-label={developerArena ? 'MVS Developer Combat Arena' : 'MVS Story Mode'}
    >
      <Canvas
        className="game-canvas"
        shadows={{ type: PCFShadowMap }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        camera={{ position: [0, 5, 10], fov: 48, near: 0.1, far: 80 }}
        fallback={<div className="webgl-fallback">This training yard needs WebGL enabled in your desktop browser.</div>}
      >
        <Suspense fallback={null}><GameWorld inputRef={inputRef} /></Suspense>
      </Canvas>
      <GameHud
        onActivate={activateGame}
        onOpenSystem={() => {
          setActiveOverlay('system')
          if (document.pointerLockElement) document.exitPointerLock()
        }}
        onResetEnemy={() => { inputRef.current.resetEnemyQueued = true }}
        onResetPlayer={() => { inputRef.current.resetPlayerQueued = true }}
      />
      {activeOverlay === 'system' && <VampireSystem onClose={() => setActiveOverlay(null)} />}
      {activeOverlay === 'dialogue' && developerArena && (
        <DialoguePanel
          dialogue={instructorDialogueState}
          onChoice={handleDialogueChoice}
          onClose={() => setActiveOverlay(null)}
        />
      )}
      {activeOverlay === 'dialogue' && !developerArena && storyDialogue && (
        <DialoguePanel
          dialogue={storyDialogue}
          onChoice={(choice) => handleStoryDialogueChoice(choice.id)}
          onClose={() => { setStoryDialogue(null); setActiveOverlay(null) }}
        />
      )}
      {activeOverlay === 'cutscene' && requestedCutsceneId && (
        <StoryCutscenePanel key={requestedCutsceneId} cutscene={storyCutscenes.find((item) => item.id === requestedCutsceneId)!} onComplete={completeCutscene} />
      )}
    </main>
  )
}

export default App
