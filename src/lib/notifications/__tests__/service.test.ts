import {api} from '@bsky/sdk'

import {getPushRegistrationTarget} from '../service'

jest.mock('#/env', () => ({
  ...jest.requireActual('#/env'),
  TORAH_ISOLATED_NETWORK: true,
  BLUESKY_PROXY_DID: 'did:web:appview.torah-test.invalid',
}))
jest.mock('expo-application', () => ({
  applicationId: 'com.davidpovarsky.torahsocial',
}))

const env = jest.requireMock('#/env') as {
  TORAH_ISOLATED_NETWORK: boolean
  BLUESKY_PROXY_DID: string
}
const native = jest.requireMock('expo-application') as {
  applicationId: string | null
}

beforeEach(() => {
  env.TORAH_ISOLATED_NETWORK = true
  env.BLUESKY_PROXY_DID = 'did:web:appview.torah-test.invalid'
  native.applicationId = 'com.davidpovarsky.torahsocial'
})

it.each([
  'https://pds.torah-test.invalid',
  'https://staging.torah-test.invalid',
])(
  'keeps both registration and removal on the configured network for %s',
  service => {
    expect(getPushRegistrationTarget(service)).toEqual({
      serviceDid: 'did:web:appview.torah-test.invalid',
      appId: 'com.davidpovarsky.torahsocial',
    })
  },
)

it('uses the actual installed identifier, including an authorized signing suffix', () => {
  native.applicationId = 'com.davidpovarsky.torahsocial.test'
  expect(getPushRegistrationTarget().appId).toBe(native.applicationId)
})

it('does not register a token under another app when the native identity is absent', () => {
  native.applicationId = null
  expect(() => getPushRegistrationTarget()).toThrow('installed application ID')
})

it.each([
  'did:web:api.bsky.app',
  'did:web:api.staging.bsky.dev',
  'did:web:api.bsky.chat',
  api.moderation.did,
])('rejects public service %s before a token can be sent', did => {
  env.BLUESKY_PROXY_DID = did
  expect(() => getPushRegistrationTarget()).toThrow(
    'own configured service DID',
  )
})

it('retains upstream production and staging routing outside isolated mode', () => {
  env.TORAH_ISOLATED_NETWORK = false
  expect(getPushRegistrationTarget('https://bsky.social')).toEqual({
    serviceDid: 'did:web:api.bsky.app',
    appId: 'xyz.blueskyweb.app',
  })
  expect(getPushRegistrationTarget('https://staging.bsky.dev')).toEqual({
    serviceDid: 'did:web:api.staging.bsky.dev',
    appId: 'xyz.blueskyweb.app',
  })
})
