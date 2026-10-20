import type { StoryChapterDefinition } from '../../game/story/types'

// A compressed, playable campaign spine. Scene dialogue and encounters marked here as
// game-original bridge content do not claim to reproduce unpublished/unchecked details.
export const academyAssessmentChapter: StoryChapterDefinition = {
  id: 'academy-assessment',
  title: 'The Academy Tests',
  sourceNotes: ['My Vampire System chapters 4–111: compressed academy progression; test dialogue and sparring are game-original bridge scenes.'],
  nextChapterId: 'planet-caladi',
  missions: [
    {
      id: 'academy-assessment-floor',
      title: 'Assessment Day',
      summary: 'Report for testing while keeping the Vampire System private.',
      locationId: 'academy-testing',
      objectives: [
        { id: 'assessment-guidance', description: 'Speak with the assessment supervisor', event: { kind: 'dialogueChoice', targetId: 'assessment-guidance' } },
        { id: 'assessment-ring', description: 'Step into the testing ring', event: { kind: 'enterZone', targetId: 'assessment-ring' } },
        { id: 'assessment-results', description: 'See the academy assessment begin', event: { kind: 'cutsceneCompleted', targetId: 'assessment-results' }, checkpointId: 'academy-assessment' },
      ],
      nextMissionId: 'academy-field-exercise',
    },
    {
      id: 'academy-field-exercise',
      title: 'Field Exercise',
      summary: 'Take part in a supervised academy sparring exercise.',
      locationId: 'academy-training-ground',
      activity: 'combat',
      combatEncounter: {
        id: 'academy-cadet-spar', displayName: 'Academy Sparring Cadet', modelId: 'cadet',
        maxHealth: 78, pursuitSpeed: 1.1, meleeRange: 1.65, attackDamage: 7,
        attackWindupMs: 1050, attackActiveMs: 230, attackRecoveryMs: 1000,
      },
      objectives: [
        { id: 'field-exercise-briefing', description: 'Listen to the field exercise briefing', event: { kind: 'cutsceneCompleted', targetId: 'field-exercise-briefing' } },
        { id: 'academy-spar', description: 'Complete the supervised sparring match', event: { kind: 'combatCompleted', targetId: 'academy-spar' }, xpReward: 20, checkpointId: 'academy-training-complete', flags: ['academy-training-complete'] },
      ],
      nextMissionId: 'academy-transition',
    },
    {
      id: 'academy-transition',
      title: 'Orders Beyond the Academy',
      summary: 'The academy story moves from controlled tests toward a field deployment.',
      locationId: 'academy',
      objectives: [
        { id: 'caladi-orders', description: 'Receive the next deployment orders', event: { kind: 'cutsceneCompleted', targetId: 'caladi-orders' }, checkpointId: 'caladi-orders' },
      ],
    },
  ],
}

export const planetCaladiChapter: StoryChapterDefinition = {
  id: 'planet-caladi',
  title: 'Planet Caladi',
  sourceNotes: ['My Vampire System chapters 112–138: Planet Caladi, the Red Zone, and early Dalki encounters. The field route is compressed for gameplay.'],
  nextChapterId: 'the-arrivals',
  missions: [
    {
      id: 'caladi-deployment',
      title: 'The Red Zone',
      summary: 'Cross a harsh desert training area and reach the water point.',
      locationId: 'caladi-desert',
      objectives: [
        { id: 'caladi-briefing', description: 'Review the Caladi deployment', event: { kind: 'cutsceneCompleted', targetId: 'caladi-briefing' } },
        { id: 'caladi-well', description: 'Reach the desert water point', event: { kind: 'enterZone', targetId: 'caladi-well' }, checkpointId: 'caladi-water-point' },
        { id: 'caladi-contact', description: 'Respond to the Dalki contact', event: { kind: 'cutsceneCompleted', targetId: 'caladi-contact' } },
        { id: 'caladi-dalki', description: 'Survive the Dalki encounter', event: { kind: 'combatCompleted', targetId: 'caladi-dalki' }, xpReward: 35, checkpointId: 'caladi-contact-survived', flags: ['caladi-contact-survived'] },
      ],
      activity: 'combat',
      combatEncounter: {
        id: 'caladi-dalki-scout', displayName: 'Dalki Opponent', modelId: 'dalki',
        maxHealth: 150, pursuitSpeed: 1.25, meleeRange: 1.9, attackDamage: 12,
        attackWindupMs: 1150, attackActiveMs: 240, attackRecoveryMs: 1050,
      },
      nextMissionId: 'caladi-extraction',
    },
    {
      id: 'caladi-extraction',
      title: 'Regroup',
      summary: 'Check in at the temporary outpost and regroup with the squad.',
      locationId: 'frontier-outpost',
      objectives: [
        { id: 'request-extraction', description: 'Respond to the squad extraction call', event: { kind: 'dialogueChoice', targetId: 'request-extraction' } },
        { id: 'caladi-extraction-scene', description: 'Leave the Red Zone', event: { kind: 'cutsceneCompleted', targetId: 'caladi-extraction-scene' }, checkpointId: 'caladi-complete', flags: ['caladi-arc-complete'] },
      ],
    },
  ],
}

export const arrivalsChapter: StoryChapterDefinition = {
  id: 'the-arrivals',
  title: 'The Arrivals',
  sourceNotes: ['My Vampire System chapters 139–534: volumes titled They Arrive! and A New World. This chapter compresses their long transition and conflict arcs.'],
  nextChapterId: 'human-conflict',
  missions: [
    {
      id: 'new-world-arrival',
      title: 'A New World',
      summary: 'Move through a crisis far from the academy as the wider conflict grows.',
      locationId: 'frontier-outpost',
      objectives: [
        { id: 'arrivals-scene', description: 'Take in the changing situation', event: { kind: 'cutsceneCompleted', targetId: 'arrivals-scene' }, checkpointId: 'new-world-arrival' },
        { id: 'arrival-choice', description: 'Decide how to answer the squad call', event: { kind: 'dialogueChoice', targetId: 'arrival-choice' } },
      ],
      nextMissionId: 'dalki-invasion',
    },
    {
      id: 'dalki-invasion',
      title: 'Hold the Line',
      summary: 'Defend an outpost during a Dalki assault.',
      locationId: 'dalki-front',
      activity: 'combat',
      combatEncounter: {
        id: 'frontier-dalki-assault', displayName: 'Dalki Attacker', modelId: 'dalki',
        maxHealth: 175, pursuitSpeed: 1.3, meleeRange: 1.95, attackDamage: 13,
        attackWindupMs: 1200, attackActiveMs: 250, attackRecoveryMs: 1100,
      },
      objectives: [
        { id: 'invasion-alert', description: 'Hear the outpost alert', event: { kind: 'cutsceneCompleted', targetId: 'invasion-alert' } },
        { id: 'invasion-combat', description: 'Stop the Dalki attacker', event: { kind: 'combatCompleted', targetId: 'invasion-combat' }, xpReward: 45, checkpointId: 'outpost-held' },
        { id: 'invasion-after', description: 'See the conflict widen', event: { kind: 'cutsceneCompleted', targetId: 'invasion-after' }, flags: ['first-invasion-held'] },
      ],
    },
  ],
}

export const humanConflictChapter: StoryChapterDefinition = {
  id: 'human-conflict',
  title: 'A Divided World',
  sourceNotes: ['My Vampire System chapters 535–945: volumes titled Civil War, Battle for the Throne, and The Greatest Human? Missions here are game-original summaries of the extended faction conflict.'],
  nextChapterId: 'return-and-warning',
  missions: [
    {
      id: 'faction-council',
      title: 'An Uneasy Council',
      summary: 'Listen to competing accounts as human groups struggle over power.',
      locationId: 'vampire-hall',
      objectives: [
        { id: 'council-opening', description: 'Enter the council chamber', event: { kind: 'cutsceneCompleted', targetId: 'council-opening' } },
        { id: 'council-choice', description: 'Hear the faction representative', event: { kind: 'dialogueChoice', targetId: 'council-choice' }, checkpointId: 'council-heard' },
      ],
      nextMissionId: 'faction-trial',
    },
    {
      id: 'faction-trial',
      title: 'Trial by Combat',
      summary: 'Face a faction combatant in an original game bridge encounter.',
      locationId: 'vampire-hall',
      activity: 'combat',
      combatEncounter: {
        id: 'faction-combatant', displayName: 'Faction Combatant', modelId: 'vampire',
        maxHealth: 190, pursuitSpeed: 1.35, meleeRange: 1.8, attackDamage: 14,
        attackWindupMs: 1150, attackActiveMs: 240, attackRecoveryMs: 1100,
      },
      objectives: [
        { id: 'trial-intro', description: 'Prepare for the combat trial', event: { kind: 'cutsceneCompleted', targetId: 'trial-intro' } },
        { id: 'trial-fight', description: 'Complete the combat trial', event: { kind: 'combatCompleted', targetId: 'trial-fight' }, xpReward: 55, flags: ['faction-trial-complete'] },
        { id: 'trial-aftermath', description: 'Continue through the shifting alliances', event: { kind: 'cutsceneCompleted', targetId: 'trial-aftermath' } },
      ],
    },
  ],
}

export const returnAndWarningChapter: StoryChapterDefinition = {
  id: 'return-and-warning',
  title: 'The Changing World',
  sourceNotes: ['My Vampire System chapters 946–1191: the official catalog marks a grand return, a changing world, and preparations for a wide-scale war. This is a compressed lead-in.'],
  nextChapterId: 'dalki-war',
  missions: [
    {
      id: 'return-briefing',
      title: 'A Grand Return',
      summary: 'Return to a changed world and hear the latest situation report.',
      locationId: 'war-room',
      objectives: [
        { id: 'return-scene', description: 'Take in the return', event: { kind: 'cutsceneCompleted', targetId: 'return-scene' }, checkpointId: 'returned-to-earth' },
        { id: 'return-briefing-choice', description: 'Speak with the operations aide', event: { kind: 'dialogueChoice', targetId: 'return-briefing-choice' } },
      ],
      nextMissionId: 'wide-scale-warning',
    },
    {
      id: 'wide-scale-warning',
      title: 'Preparing for the Worst',
      summary: 'Respond to a rising threat across the human forces.',
      locationId: 'war-room',
      objectives: [
        { id: 'world-changing-day', description: 'Review the new threat report', event: { kind: 'cutsceneCompleted', targetId: 'world-changing-day' }, checkpointId: 'wide-scale-alert', flags: ['wide-scale-alert'] },
        { id: 'mobilization-orders', description: 'Receive mobilization orders', event: { kind: 'cutsceneCompleted', targetId: 'mobilization-orders' } },
      ],
    },
  ],
}

export const dalkiWarChapter: StoryChapterDefinition = {
  id: 'dalki-war',
  title: 'The Dalki War',
  sourceNotes: ['My Vampire System chapter 1192 is titled The Full War Starts. The playable chapter ends at the opening of that full-scale conflict.'],
  missions: [
    {
      id: 'full-war-alert',
      title: 'The Full War Starts',
      summary: 'A full-scale war alert changes the mission from preparation to survival.',
      locationId: 'war-room',
      objectives: [
        { id: 'full-war-starts', description: 'Respond to the full-scale war alert', event: { kind: 'cutsceneCompleted', targetId: 'full-war-starts' }, checkpointId: 'dalki-war-begins', flags: ['dalki-war-begins'] },
      ],
      nextMissionId: 'first-war-front',
    },
    {
      id: 'first-war-front',
      title: 'The First Front',
      summary: 'Hold a forward position as the full conflict begins.',
      locationId: 'dalki-front',
      activity: 'combat',
      combatEncounter: {
        id: 'full-war-dalki', displayName: 'Dalki Warrior', modelId: 'dalki',
        maxHealth: 230, pursuitSpeed: 1.4, meleeRange: 2.05, attackDamage: 16,
        attackWindupMs: 1250, attackActiveMs: 260, attackRecoveryMs: 1150,
      },
      objectives: [
        { id: 'frontline-briefing', description: 'Take your position on the first front', event: { kind: 'cutsceneCompleted', targetId: 'frontline-briefing' } },
        { id: 'frontline-combat', description: 'Survive the first Dalki engagement', event: { kind: 'combatCompleted', targetId: 'frontline-combat' }, xpReward: 75, checkpointId: 'first-front-held', flags: ['first-war-engagement-held'] },
        { id: 'campaign-war-ending', description: 'Witness the war’s opening', event: { kind: 'cutsceneCompleted', targetId: 'campaign-war-ending' } },
      ],
    },
  ],
}

export const campaignChapters: StoryChapterDefinition[] = [
  academyAssessmentChapter,
  planetCaladiChapter,
  arrivalsChapter,
  humanConflictChapter,
  returnAndWarningChapter,
  dalkiWarChapter,
]
