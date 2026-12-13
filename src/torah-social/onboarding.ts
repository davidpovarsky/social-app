import {
  BSKY_APP_ACCOUNT_DID,
  DISCOVER_SAVED_FEED,
  TIMELINE_SAVED_FEED,
  VIDEO_SAVED_FEED,
} from '#/lib/constants'
import {type app} from '#/lexicons'

/** Keep automatic onboarding defaults within the selected network. */
export function getOnboardingDefaults({
  isolatedNetwork,
  starterPackDids = [],
}: {
  isolatedNetwork: boolean
  starterPackDids?: string[]
}): {
  followDids: string[]
  feeds: Pick<app.bsky.actor.defs.SavedFeed, 'type' | 'value' | 'pinned'>[]
} {
  return {
    followDids: isolatedNetwork
      ? [...starterPackDids]
      : [BSKY_APP_ACCOUNT_DID, ...starterPackDids],
    feeds: isolatedNetwork
      ? [TIMELINE_SAVED_FEED]
      : [DISCOVER_SAVED_FEED, TIMELINE_SAVED_FEED, VIDEO_SAVED_FEED],
  }
}
