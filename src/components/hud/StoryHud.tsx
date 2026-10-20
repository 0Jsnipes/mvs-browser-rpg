import { openingChapter } from '../../content/story/openingChapter'
import { getActiveStoryMission, getActiveStoryObjective } from '../../game/story/StoryEngine'
import { useGameStore } from '../../stores/gameStore'
import { useProgressStore } from '../../stores/progressStore'
import './StoryHud.css'

export function StoryHud({ onActivate, onOpenSystem }: { onActivate: () => void; onOpenSystem: () => void }) {
  const pointerLocked = useGameStore((state) => state.pointerLocked)
  const statusMessage = useGameStore((state) => state.statusMessage)
  const activeOverlay = useGameStore((state) => state.activeOverlay)
  const nearbyInteraction = useGameStore((state) => state.nearbyStoryInteraction)
  const story = useProgressStore((state) => state.story)
  const level = useProgressStore((state) => state.level)
  const xp = useProgressStore((state) => state.xp)
  const mission = getActiveStoryMission(openingChapter, story)
  const objective = getActiveStoryObjective(openingChapter, story)

  return <div className={`story-hud ${pointerLocked ? 'story-hud-locked' : ''}`}>
    <header className="story-header">
      <div className="story-brand"><span>Q</span><div><small>MVS // STORY MODE</small><b>{openingChapter.title}</b></div></div>
      <div className="story-instance"><i /> CHAPTER 01 <em /> {mission?.locationId.replaceAll('-', ' ').toUpperCase() ?? 'CHAPTER COMPLETE'}</div>
      <button className="story-system-open" data-ui type="button" onClick={onOpenSystem}>VAMPIRE SYSTEM <kbd>TAB</kbd></button>
    </header>

    {mission && objective && <aside className="story-objective" aria-label="Story objective">
      <div className="story-objective-meta"><span>MISSION // {mission.title.toUpperCase()}</span><b>LV {String(level).padStart(2, '0')} · {xp} EXP</b></div>
      <p>{objective.description}</p>
      {story.checkpointId && <small>CHECKPOINT // {story.checkpointId.replaceAll('-', ' ').toUpperCase()}</small>}
    </aside>}

    {nearbyInteraction && !activeOverlay && pointerLocked && <div className="story-interact-hint"><kbd>E</kbd><span>{nearbyInteraction.label.toUpperCase()}</span></div>}
    <div className="story-reticle" aria-hidden="true"><i /><i /><i /><i /></div>
    <div className={`story-toast ${statusMessage ? 'visible' : ''}`} role="status" aria-live="polite">{statusMessage}</div>

    {!pointerLocked && <div className="story-entry-overlay"><div className="story-entry-card">
      <span className="story-chapter-mark">01</span>
      <small>MY VAMPIRE SYSTEM // OPENING CHAPTER</small>
      <h1>{mission?.title ?? 'Chapter complete'}</h1>
      <p>{mission?.summary ?? 'The approved opening chapter is complete.'}</p>
      <button data-ui type="button" onClick={onActivate}><kbd>CLICK</kbd><span>TO BEGIN STORY</span></button>
      <footer>WASD MOVE · MOUSE LOOK · E INTERACT · TAB SYSTEM</footer>
    </div></div>}

    <footer className="story-footer">
      <span>WASD MOVE <i>·</i> E INTERACT <i>·</i> MOUSE LOOK</span>
      <button data-ui type="button" onClick={() => useGameStore.getState().setDeveloperArena(true)}>DEV ARENA <kbd>~</kbd></button>
    </footer>
  </div>
}
