import { openingCutscenes } from './openingCutscenes'
import { campaignCutscenes } from './campaignCutscenes'

// Cutscene ids are referenced by chapter objective events.
export const storyCutscenes = [...openingCutscenes, ...campaignCutscenes]
