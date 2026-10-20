import { useState } from 'react'
import type { StoryCutsceneDefinition } from '../../content/story/openingCutscenes'
import './StoryCutscenePanel.css'

export function StoryCutscenePanel({ cutscene, onComplete }: { cutscene: StoryCutsceneDefinition; onComplete: () => void }) {
  const [beatIndex, setBeatIndex] = useState(0)
  const isLastBeat = beatIndex >= cutscene.beats.length - 1
  const advance = () => {
    if (isLastBeat) onComplete()
    else setBeatIndex((current) => current + 1)
  }
  return <div className="story-cutscene-backdrop" data-ui data-ui-modal>
    <section className="story-cutscene" role="dialog" aria-modal="true" aria-labelledby="story-cutscene-title" data-ui data-ui-modal>
      <div className="cutscene-overline"><span>STORY EVENT</span><i />{String(beatIndex + 1).padStart(2, '0')} / {String(cutscene.beats.length).padStart(2, '0')}</div>
      <h2 id="story-cutscene-title">{cutscene.title}</h2>
      <p>{cutscene.beats[beatIndex]}</p>
      <div className="cutscene-progress"><i style={{ width: `${((beatIndex + 1) / cutscene.beats.length) * 100}%` }} /></div>
      <footer><button type="button" onClick={onComplete}>SKIP</button><button className="cutscene-next" type="button" onClick={advance}>{isLastBeat ? 'CONTINUE' : 'NEXT'} <span>↗</span></button></footer>
    </section>
  </div>
}
