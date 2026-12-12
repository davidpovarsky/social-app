import {type Service} from '@atproto/lex'
import {type DidString, ensureValidDid} from '@atproto/syntax'
import {api} from '@bsky/sdk'

import {BLUESKY_PROXY_DID, MOD_PROXY_DID, TORAH_ISOLATED_NETWORK} from '#/env'

/** Fail before sending private data if an isolated build has a public default. */
export function getIsolatedAppviewDid(): DidString {
  return requireIndependentDid(BLUESKY_PROXY_DID)
}

/** Honor an explicitly separate local moderator, otherwise use cohosting. */
export function getIsolatedReportService(
  moderationService: string | undefined = MOD_PROXY_DID,
): Service {
  const appviewDid = getIsolatedAppviewDid()
  const moderationDid = moderationService
    ? requireIndependentDid(moderationService)
    : appviewDid
  return moderationDid === appviewDid
    ? `${appviewDid}#bsky_appview`
    : `${moderationDid}#atproto_labeler`
}

/** Keep inbox list, detail and appeal requests on the same service contract. */
export function getModerationInboxService(
  moderationService?: DidString,
): Service {
  return TORAH_ISOLATED_NETWORK
    ? getIsolatedReportService(moderationService)
    : `${moderationService || MOD_PROXY_DID || api.moderation.did}#atproto_labeler`
}

function requireIndependentDid(did: string): DidString {
  ensureValidDid(did)
  if (
    did === api.moderation.did ||
    (did.startsWith('did:web:') &&
      /(^|\.)(bsky\.(app|social|network|chat|dev))$/.test(
        new URL(`https://${decodeURIComponent(did.split(':')[2])}`).hostname,
      ))
  ) {
    throw new Error('Torah Social requires its own configured service DID')
  }
  return did
}
