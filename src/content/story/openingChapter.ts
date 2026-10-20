import type { StoryChapterDefinition } from '../../game/story/types'

// The opening arc follows only events established in WebNovel chapters 1–3.
// Scenes summarize those events; they do not add alternate canon outcomes.
export const openingChapter: StoryChapterDefinition = {
  id: 'opening-chapter',
  title: 'The First Day',
  sourceNotes: ['My Vampire System chapters 1–3: Just an Old Book, Daily Quest, Military School'],
  nextChapterId: 'academy-assessment',
  missions: [
    {
      id: 'school-corridor',
      title: 'The Last Day of School',
      summary: 'Move through the school corridor during Quinn’s last day.',
      locationId: 'school-corridor',
      objectives: [
        { id: 'reach-confrontation', description: 'Approach the commotion in the corridor', event: { kind: 'enterZone', targetId: 'hallway-incident' } },
        { id: 'leave-school', description: 'Continue to Quinn’s apartment', event: { kind: 'cutsceneCompleted', targetId: 'hallway-confrontation' }, checkpointId: 'school-corridor-complete' },
      ],
      nextMissionId: 'inherited-book',
    },
    {
      id: 'inherited-book',
      title: 'The Inherited Book',
      summary: 'At home, Quinn returns to the book left by his parents.',
      locationId: 'apartment',
      objectives: [
        { id: 'inspect-book', description: 'Inspect the book on the desk', event: { kind: 'interact', targetId: 'inherited-book' } },
        { id: 'book-awakening', description: 'Witness the book’s response', event: { kind: 'cutsceneCompleted', targetId: 'book-awakening' }, checkpointId: 'book-awakened', flags: ['book-awakened'] },
      ],
      nextMissionId: 'system-awakening',
    },
    {
      id: 'system-awakening',
      title: 'A New Interface',
      summary: 'Quinn wakes and discovers the Vampire System.',
      locationId: 'apartment',
      objectives: [
        { id: 'wake-to-system', description: 'Read the system’s first status', event: { kind: 'cutsceneCompleted', targetId: 'system-awakening' }, checkpointId: 'system-discovered', flags: ['system-discovered'] },
        { id: 'daily-water-quest', description: 'Complete the two-litre water quest', event: { kind: 'interact', targetId: 'water-bottles' }, xpReward: 5, checkpointId: 'water-quest-complete', flags: ['water-quest-complete'] },
      ],
      nextMissionId: 'sergeant-griff',
    },
    {
      id: 'sergeant-griff',
      title: 'Departure',
      summary: 'Sergeant Griff arrives to take Quinn to military school.',
      locationId: 'apartment',
      objectives: [
        { id: 'leave-with-griff', description: 'Leave with Sergeant Griff', event: { kind: 'dialogueChoice', targetId: 'depart-with-griff' }, checkpointId: 'departed-with-griff' },
      ],
      nextMissionId: 'direct-sunlight',
    },
    {
      id: 'direct-sunlight',
      title: 'Direct Sunlight',
      summary: 'The sunlight effect appears as Quinn steps outside.',
      locationId: 'apartment-exterior',
      objectives: [
        { id: 'step-into-sunlight', description: 'Step outside into the sunlight', event: { kind: 'enterZone', targetId: 'sunlight-zone' } },
        {
          id: 'sunlight-effect',
          description: 'Read the sunlight notification',
          event: { kind: 'cutsceneCompleted', targetId: 'sunlight-effect' },
          checkpointId: 'sunlight-discovered',
          flags: ['sunlight-discovered'],
          startsTimedObjective: {
            id: 'sunlight-avoidance',
            description: 'Avoid direct sunlight for 8 hours',
            durationMs: 8 * 60 * 60 * 1000,
            xpReward: 5,
            checkpointId: 'sunlight-quest-complete',
            flags: ['sunlight-quest-complete'],
          },
        },
        { id: 'reach-bus', description: 'Board the waiting bus', event: { kind: 'interact', targetId: 'bus-door' } },
      ],
      nextMissionId: 'bus-transit',
    },
    {
      id: 'bus-transit',
      title: 'The Journey',
      summary: 'The bus journey ends with Quinn arriving at the academy.',
      locationId: 'bus',
      objectives: [
        { id: 'bus-cutscene', description: 'Continue the journey', event: { kind: 'cutsceneCompleted', targetId: 'bus-transit' }, checkpointId: 'academy-arrival' },
      ],
      nextMissionId: 'academy-arrival',
    },
    {
      id: 'academy-arrival',
      title: 'Military Academy',
      summary: 'Quinn arrives, receives a student wrist device, and hears that testing will begin.',
      locationId: 'academy',
      objectives: [
        { id: 'academy-briefing', description: 'Hear that the students’ levels will be tested', event: { kind: 'cutsceneCompleted', targetId: 'academy-arrival' }, checkpointId: 'assessment-announced', flags: ['assessment-announced'] },
      ],
    },
  ],
}
