export interface StoryInteractionDefinition {
  id: string
  locationId: string
  label: string
  kind: 'interact' | 'zone' | 'dialogue'
  position: [number, number, number]
  radius: number
  dialogueId?: string
  eventTargetId?: string
  characterId?: 'instructor' | 'cadet' | 'vampire' | 'griff'
}

export const openingInteractions: StoryInteractionDefinition[] = [
  { id: 'hallway-incident', locationId: 'school-corridor', label: 'Hallway confrontation', kind: 'zone', position: [0, 0, -0.5], radius: 1.35 },
  { id: 'inherited-book', locationId: 'apartment', label: 'Inspect inherited book', kind: 'interact', position: [2.1, 0, 0.25], radius: 2 },
  { id: 'water-bottles', locationId: 'apartment', label: 'Drink water', kind: 'interact', position: [-3.2, 0, 0.25], radius: 2 },
  { id: 'sergeant-griff', locationId: 'apartment', label: 'Speak with Sergeant Griff', kind: 'dialogue', position: [0, 0, -4.5], radius: 2.2, dialogueId: 'sergeant-griff-departure', eventTargetId: 'depart-with-griff', characterId: 'griff' },
  { id: 'sunlight-zone', locationId: 'apartment-exterior', label: 'Direct sunlight', kind: 'zone', position: [0, 0, 0.25], radius: 1.4 },
  { id: 'bus-door', locationId: 'apartment-exterior', label: 'Board the bus', kind: 'interact', position: [0, 0, -4.5], radius: 2.2 },
]
