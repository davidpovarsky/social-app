import {type ReactNode} from 'react'
import {type Client} from '@atproto/lex'
import {type DidString} from '@atproto/syntax'
import {api} from '@bsky/sdk'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {act, renderHook, waitFor} from '@testing-library/react-native'

import {createLexClient} from '#/lib/lexClient'
import {
  useAppealModerationInboxSubjectMutation,
  useModerationInboxReportQuery,
  useModerationInboxSubjectQuery,
  useModerationInboxUnreadCountQuery,
  useUpdateModerationInboxSeenMutation,
} from '#/state/queries/moderation-inbox'

const local = 'did:web:appview.torah-test.invalid'
const separate = 'did:web:moderation.torah-test.invalid'
const account = 'did:plc:abcdefghijklmnopqrstuvwx'
let mockClient: Client

// The request-body serializer needs the real CID implementation.
jest.unmock('multiformats/cid')

jest.mock('#/env', () => ({
  ...jest.requireActual('#/env'),
  TORAH_ISOLATED_NETWORK: true,
  BLUESKY_PROXY_DID: 'did:web:appview.torah-test.invalid',
  MOD_PROXY_DID: undefined,
}))
jest.mock('#/state/session', () => ({
  useFirstPartyProxyClient: () => mockClient,
  useLabelerProxyClient: () => mockClient,
  useSession: () => ({
    hasSession: true,
    currentAccount: {did: 'did:plc:abcdefghijklmnopqrstuvwx'},
  }),
}))
jest.mock('#/analytics/identifiers', () => ({
  getDeviceId: () => 'synthetic-device',
  getSessionId: () => 'synthetic-session',
}))
jest.mock('@lingui/react', () => ({
  useLingui: () => ({_: (value: {message: string}) => value.message}),
}))
jest.mock('#/components/Toast', () => ({show: jest.fn()}))
jest.mock('#/logger', () => ({logger: {error: jest.fn()}}))

const env = jest.requireMock<{
  TORAH_ISOLATED_NETWORK: boolean
  BLUESKY_PROXY_DID: string
  MOD_PROXY_DID?: string
}>('#/env')
const mockFetch = jest.fn((_path: string, _init: RequestInit) =>
  Promise.resolve(
    new Response(
      JSON.stringify({
        error: 'MethodNotImplemented',
        message: 'Synthetic unavailable moderation inbox',
      }),
      {status: 501, headers: {'content-type': 'application/json'}},
    ),
  ),
)

function wrapper({children}: {children: ReactNode}) {
  return (
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: {
            queries: {retry: false, gcTime: 0},
            mutations: {retry: false, gcTime: 0},
          },
        })
      }>
      {children}
    </QueryClientProvider>
  )
}

beforeEach(() => {
  mockFetch.mockClear()
  env.TORAH_ISOLATED_NETWORK = true
  env.BLUESKY_PROXY_DID = local
  env.MOD_PROXY_DID = undefined
  mockClient = createLexClient({did: account, fetchHandler: mockFetch})
})

it.each([
  [true, local, `${local}#bsky_appview`],
  [true, separate, `${separate}#atproto_labeler`],
  [false, local, `${local}#atproto_labeler`],
] as const)(
  'uses the actual SDK proxy header for all subject operations: isolated=%s, service=%s',
  async (isolated, moderationService, expected) => {
    env.TORAH_ISOLATED_NETWORK = isolated
    const report = renderHook(
      () => useModerationInboxReportQuery({moderationService, id: 42}),
      {wrapper},
    )
    await waitFor(() => expect(report.result.current.isError).toBe(true))
    const subject = renderHook(
      () =>
        useModerationInboxSubjectQuery({moderationService, subject: account}),
      {wrapper},
    )
    await waitFor(() => expect(subject.result.current.isError).toBe(true))
    const appeal = renderHook(
      () => useAppealModerationInboxSubjectMutation(moderationService),
      {wrapper},
    )
    await act(async () => {
      await expect(
        appeal.result.current.mutateAsync({
          subject: {$type: 'com.atproto.admin.defs#repoRef', did: account},
          reason: 'Synthetic appeal',
        }),
      ).rejects.toMatchObject({status: 501, error: 'MethodNotImplemented'})
    })
    await waitFor(() => expect(appeal.result.current.isError).toBe(true))
    expect(mockFetch).toHaveBeenCalledTimes(3)
    expect(
      mockFetch.mock.calls.map(([path]) => String(path).split('?')[0]),
    ).toEqual([
      '/xrpc/tools.ozone.inbox.getReport',
      '/xrpc/tools.ozone.inbox.getActionedSubject',
      '/xrpc/tools.ozone.inbox.appealActionedSubject',
    ])
    for (const [, init] of mockFetch.mock.calls) {
      expect(new Headers(init.headers).get('atproto-proxy')).toBe(expected)
    }
  },
)

it.each([
  [true, undefined, `${local}#bsky_appview`],
  [true, separate, `${separate}#atproto_labeler`],
  [false, undefined, `${api.moderation.did}#atproto_labeler`],
] as const)(
  'keeps default inbox queries on the configured service: isolated=%s, configured=%s',
  async (isolated, configured, expected) => {
    env.TORAH_ISOLATED_NETWORK = isolated
    env.MOD_PROXY_DID = configured
    const hook = renderHook(() => useModerationInboxUnreadCountQuery(), {
      wrapper,
    })
    await waitFor(() => expect(hook.result.current.isError).toBe(true))
    expect(mockFetch).toHaveBeenCalledTimes(1)
    expect(
      new Headers(mockFetch.mock.calls[0][1].headers).get('atproto-proxy'),
    ).toBe(expected)
  },
)

it('rejects a public moderation authority before any isolated subject request', async () => {
  const moderationService = api.moderation.did as DidString
  const report = renderHook(
    () => useModerationInboxReportQuery({moderationService, id: 42}),
    {wrapper},
  )
  await waitFor(() => expect(report.result.current.isError).toBe(true))
  expect(report.result.current.error?.message).toContain(
    'own configured service DID',
  )
  const subject = renderHook(
    () => useModerationInboxSubjectQuery({moderationService, subject: account}),
    {wrapper},
  )
  await waitFor(() => expect(subject.result.current.isError).toBe(true))
  expect(subject.result.current.error?.message).toContain(
    'own configured service DID',
  )
  const appeal = renderHook(
    () => useAppealModerationInboxSubjectMutation(moderationService),
    {wrapper},
  )
  await act(async () => {
    await expect(
      appeal.result.current.mutateAsync({
        subject: {$type: 'com.atproto.admin.defs#repoRef', did: account},
      }),
    ).rejects.toThrow('own configured service DID')
  })
  await waitFor(() => expect(appeal.result.current.isError).toBe(true))
  expect(mockFetch).not.toHaveBeenCalled()
})

it('rejects a public AppView default before any isolated inbox request', async () => {
  env.BLUESKY_PROXY_DID = 'did:web:api.bsky.app'
  const hook = renderHook(() => useModerationInboxUnreadCountQuery(), {wrapper})
  await waitFor(() => expect(hook.result.current.isError).toBe(true))
  expect(hook.result.current.error?.message).toContain(
    'own configured service DID',
  )
  expect(mockFetch).not.toHaveBeenCalled()
})

it('uses the same cohosted service for marking notifications as seen', async () => {
  const hook = renderHook(
    () => useUpdateModerationInboxSeenMutation({silent: true}),
    {wrapper},
  )
  await act(async () => {
    await expect(
      hook.result.current.mutateAsync({sections: ['reports']}),
    ).rejects.toMatchObject({status: 501, error: 'MethodNotImplemented'})
  })
  await waitFor(() => expect(hook.result.current.isError).toBe(true))
  expect(mockFetch).toHaveBeenCalledTimes(1)
  expect(String(mockFetch.mock.calls[0][0])).toBe(
    '/xrpc/tools.ozone.inbox.updateSeen',
  )
  expect(
    new Headers(mockFetch.mock.calls[0][1].headers).get('atproto-proxy'),
  ).toBe(`${local}#bsky_appview`)
})
