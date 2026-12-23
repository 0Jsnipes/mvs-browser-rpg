import { useGameStore } from '../../stores/gameStore'

export function AcademyNavigation({ onResetTarget }: { onResetTarget?: () => void }) {
  const arena = useGameStore((state) => state.developerArena)
  const setArena = useGameStore((state) => state.setDeveloperArena)
  return (
    <nav data-ui className="academy-navigation" aria-label="Game modes">
      <a href={window.location.pathname} aria-label="Return to title">
        Title
      </a>
      <button type="button" onClick={() => setArena(!arena)}>
        {arena ? 'Story' : 'Arena'}
      </button>
      {onResetTarget && (
        <button type="button" onClick={onResetTarget}>
          Reset target
        </button>
      )}
    </nav>
  )
}
