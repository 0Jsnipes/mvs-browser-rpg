import { openingStoryDialogues } from './sergeantGriff'
import { campaignDialogues } from './campaignDialogues'

// Dialogue graphs are selected by id from story interaction content.
export const storyDialogues = { ...openingStoryDialogues, ...campaignDialogues }
