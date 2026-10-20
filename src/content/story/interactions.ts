import { openingInteractions } from './openingInteractions'
import { campaignInteractions } from './campaignInteractions'

// New chapter interaction data is added to this registry for scene and input lookup.
export const storyInteractions = [...openingInteractions, ...campaignInteractions]
