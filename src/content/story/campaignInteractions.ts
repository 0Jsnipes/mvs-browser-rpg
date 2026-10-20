import type { StoryInteractionDefinition } from './openingInteractions'

export const campaignInteractions: StoryInteractionDefinition[] = [
  { id: 'assessment-supervisor', locationId: 'academy-testing', label: 'Speak with assessment supervisor', kind: 'dialogue', position: [0, 0, -3.8], radius: 2.4, dialogueId: 'assessment-guidance', eventTargetId: 'assessment-guidance', characterId: 'instructor' },
  { id: 'assessment-ring', locationId: 'academy-testing', label: 'Assessment ring', kind: 'zone', position: [0, 0, -1.4], radius: 1.5 },
  { id: 'caladi-well', locationId: 'caladi-desert', label: 'Desert water point', kind: 'zone', position: [-2.7, 0, -2.2], radius: 1.6 },
  { id: 'squad-radio', locationId: 'frontier-outpost', label: 'Answer the squad radio', kind: 'dialogue', position: [-4.3, 0, 1.6], radius: 2, dialogueId: 'request-extraction', eventTargetId: 'request-extraction' },
  { id: 'arrival-radio', locationId: 'frontier-outpost', label: 'Answer the squad call', kind: 'dialogue', position: [-4.3, 0, 1.6], radius: 2, dialogueId: 'arrival-choice', eventTargetId: 'arrival-choice' },
  { id: 'faction-representative', locationId: 'vampire-hall', label: 'Speak with a faction representative', kind: 'dialogue', position: [-5, 0, -3.5], radius: 2.3, dialogueId: 'council-choice', eventTargetId: 'council-choice', characterId: 'vampire' },
  { id: 'operations-aide', locationId: 'war-room', label: 'Speak with the operations aide', kind: 'dialogue', position: [0, 0, 1.4], radius: 2.3, dialogueId: 'return-briefing-choice', eventTargetId: 'return-briefing-choice', characterId: 'cadet' },
]
