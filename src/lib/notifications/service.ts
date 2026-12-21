import {applicationId} from 'expo-application'
import {type DidString} from '@atproto/syntax'

import {PUBLIC_APPVIEW_DID, PUBLIC_STAGING_APPVIEW_DID} from '#/lib/constants'
import {TORAH_ISOLATED_NETWORK} from '#/env'
import {getIsolatedAppviewDid} from '#/torah-social/network'

/** Shared by registration and removal so a token stays on the same service. */
export function getPushRegistrationTarget(accountService?: string): {
  serviceDid: DidString
  appId: string
} {
  if (TORAH_ISOLATED_NETWORK) {
    if (!applicationId) {
      throw new Error('Push registration requires the installed application ID')
    }
    return {serviceDid: getIsolatedAppviewDid(), appId: applicationId}
  }
  return {
    serviceDid: accountService?.includes('staging')
      ? PUBLIC_STAGING_APPVIEW_DID
      : PUBLIC_APPVIEW_DID,
    appId: 'xyz.blueskyweb.app',
  }
}
