import {Client, type Client as ClientType} from '@atproto/lex'
import {api} from '@bsky/sdk'

import {account} from '#/storage'
import {
  configureAdditionalModerationAuthorities,
  configureGlobalAppLabelers,
  EU_LABELER,
} from '../additional-moderation-authorities'
import {
  configureModerationForAccount,
  configureModerationForGuest,
} from '../moderation'
import {makeAccount} from './mock-fetch'

jest.mock('#/env', () => ({
  ...jest.requireActual('#/env'),
  TORAH_ISOLATED_NETWORK: true,
  BLUESKY_PROXY_DID: 'did:web:appview.torah-test.invalid',
  MOD_PROXY_DID: 'did:web:moderation.torah-test.invalid',
}))
jest.mock('#/storage', () => ({
  account: {get: jest.fn(), set: jest.fn()},
  device: {get: jest.fn(() => ({countryCode: 'DE'}))},
}))

beforeEach(() => {
  jest.clearAllMocks()
  configureGlobalAppLabelers([])
})

it('installs the configured local authority for guests without public regional defaults', () => {
  configureModerationForGuest()
  configureAdditionalModerationAuthorities()
  expect(Client.appLabelers).toEqual(['did:web:moderation.torah-test.invalid'])
})

it('retains local subscriptions while excluding migrated public default authorities', () => {
  const appviewClient = {setLabelers: jest.fn(), call: jest.fn()}
  const chatClient = {setLabelers: jest.fn()}
  jest
    .mocked(account.get)
    .mockReturnValue([
      'did:web:moderation.torah-test.invalid',
      'did:web:local-labeler.torah-test.invalid',
      api.moderation.did,
      EU_LABELER,
    ])
  configureModerationForAccount(
    {
      appviewClient: appviewClient as unknown as ClientType,
      chatClient: chatClient as unknown as ClientType,
    },
    makeAccount({handle: 'alice.test'}),
  )
  expect(Client.appLabelers).toEqual(['did:web:moderation.torah-test.invalid'])
  expect(appviewClient.setLabelers).toHaveBeenCalledWith([
    'did:web:local-labeler.torah-test.invalid',
  ])
  expect(chatClient.setLabelers).toHaveBeenCalledWith([
    'did:web:local-labeler.torah-test.invalid',
  ])
  expect(appviewClient.call).not.toHaveBeenCalled()
})
