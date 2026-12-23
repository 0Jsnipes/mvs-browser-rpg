import { modalTrigger } from './touch'
import { AcademyNavigation } from './AcademyNavigation'
import { storyChapters, getStoryChapter } from '../../content/story/chapters'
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
  const chapter = getStoryChapter(story.chapterId)
  const chapterIndex = storyChapters.findIndex((item) => item.id === story.chapterId)
  const chapterNumber = String(Math.max(1, chapterIndex + 1)).padStart(2, '0')
  const mission = chapter ? getActiveStoryMission(chapter, story) : null
  const objective = chapter ? getActiveStoryObjective(chapter, story) : null
  const timedObjective = storyChapters.flatMap((item) => item.missions.flatMap((entry) => entry.objectives.flatMap((objective) =>
    objective.startsTimedObjective ? [objective.startsTimedObjective] : [])))
    .find((definition) => Boolean(story.timedObjectives[definition.id] && !story.timedObjectives[definition.id].completed))

  return <div inert={!!activeOverlay} className={`story-hud ${pointerLocked ? 'story-hud-locked' : ''}`}>
    <header className="story-header">
      <div className="story-brand"><span>Q</span><div><small>MVS // STORY MODE</small><b>{chapter?.title ?? 'Story Mode'}</b></div></div>
      <div className="story-instance"><i /> CHAPTER {chapterNumber} <em /> {mission?.locationId.replaceAll('-', ' ').toUpperCase() ?? 'CHAPTER COMPLETE'}</div>
      <button className="story-system-open" data-ui type="button" {...modalTrigger(onOpenSystem)}><span>Vampire </span>System <kbd>TAB</kbd></button>
    </header>

    {mission && objective && <aside className="story-objective" aria-label="Story objective">
      <div className="story-objective-meta"><span>MISSION // {mission.title.toUpperCase()}</span><b>LV {String(level).padStart(2, '0')} · {xp} EXP</b></div>
      <p>{objective.description}</p>
      {story.checkpointId && <small>CHECKPOINT // {story.checkpointId.replaceAll('-', ' ').toUpperCase()}</small>}
    </aside>}
    {timedObjective && <aside className="story-timed-quest" aria-label="Timed story quest">
      <small>DAILY QUEST // ACTIVE</small>
      <p>{timedObjective.description}</p>
      <b>REWARD // {timedObjective.xpReward} EXP</b>
    </aside>}

    {nearbyInteraction && !activeOverlay && pointerLocked && <div className="story-interact-hint"><kbd>E</kbd><span>{nearbyInteraction.label.toUpperCase()}</span></div>}
    <div className="story-reticle" aria-hidden="true"><i /><i /><i /><i /></div>
    <div className={`story-toast ${statusMessage ? 'visible' : ''}`} role="status" aria-live="polite">{statusMessage}</div>

    {!pointerLocked && !activeOverlay && <div className="story-entry-overlay"><div className="story-entry-card">
      <span className="story-chapter-mark">{chapterNumber}</span>
      <small>MY VAMPIRE SYSTEM // {chapter?.title.toUpperCase() ?? 'STORY'}</small>
      <h1>{mission?.title ?? 'Chapter complete'}</h1>
      <p>{mission?.summary ?? 'This chapter is complete.'}</p>
      <button data-ui type="button" onClick={onActivate}><span>Begin story</span></button>
      <footer><span className="desktop-help">WASD MOVE · MOUSE LOOK · E INTERACT · TAB SYSTEM</span><span className="touch-help">Left stick to move · Swipe to look</span></footer>
      <AcademyNavigation />
    </div></div>}

    <footer className="story-footer">
      <span>WASD MOVE <i>·</i> E INTERACT <i>·</i> MOUSE LOOK</span>
      <button data-ui type="button" onClick={() => useGameStore.getState().setDeveloperArena(true)}>DEV ARENA <kbd>~</kbd></button>
    </footer>
  </div>
}
