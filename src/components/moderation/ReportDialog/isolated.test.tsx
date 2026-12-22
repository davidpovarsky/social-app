import {type ReactNode} from 'react'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {act, renderHook, waitFor} from '@testing-library/react-native'

import {com, tools} from '#/lexicons'
import {useSubmitReportMutation} from './action'
import {initialState, reducer, type ReportState} from './state'
import {type ParsedReportSubject} from './types'

const mockCall = jest.fn(
  (
    _method: unknown,
    _input: com.atproto.moderation.createReport.$InputBody,
    _options: {
      service: string
      validateResponse?: boolean
      strictResponseProcessing?: boolean
    },
  ): Promise<unknown> => Promise.resolve(undefined),
)
jest.mock('#/env', () => ({
  ...jest.requireActual('#/env'),
  TORAH_ISOLATED_NETWORK: true,
  BLUESKY_PROXY_DID: 'did:web:appview.torah-test.invalid',
  MOD_PROXY_DID: undefined,
}))
jest.mock('@lingui/react', () => ({
  useLingui: () => ({_: (value: {message: string}) => value.message}),
}))
jest.mock('#/logger', () => ({logger: {info: jest.fn()}}))
jest.mock('#/state/session', () => ({
  useFirstPartyProxyClient: () => ({call: mockCall}),
  useThirdPartyProxyClient: () => ({
    call: () => Promise.reject(new Error('third-party client used')),
  }),
}))

const env = jest.requireMock<{
  BLUESKY_PROXY_DID: string
  MOD_PROXY_DID?: string
}>('#/env')
const originalDev = __DEV__
const state = {
  ...initialState,
  selectedOption: {
    title: 'Spam',
    reason: tools.ozone.report.defs.reasonMisleadingSpam.value,
  },
  details: 'Synthetic report details',
} as ReportState
const account = {
  type: 'account',
  did: 'did:plc:abcdefghijklmnopqrstuvwx',
  nsid: 'app.bsky.actor.profile',
} as Extract<ParsedReportSubject, {type: 'account'}>

function renderMutation() {
  const queryClient = new QueryClient()
  const hook = renderHook(() => useSubmitReportMutation(), {
    wrapper: ({children}: {children: ReactNode}) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  })
  return hook
}

beforeEach(() => {
  mockCall.mockReset().mockResolvedValue({id: 1})
  env.BLUESKY_PROXY_DID = 'did:web:appview.torah-test.invalid'
  env.MOD_PROXY_DID = undefined
  Object.assign(globalThis, {__DEV__: false})
})
afterEach(() => {
  Object.assign(globalThis, {__DEV__: originalDev})
})

it('submits an account to the configured AppView without a fabricated labeler profile', async () => {
  const {result} = renderMutation()
  await act(async () => {
    await result.current.mutateAsync({subject: account, state})
  })
  await waitFor(() => expect(result.current.isSuccess).toBe(true))
  expect(mockCall).toHaveBeenCalledWith(
    com.atproto.moderation.createReport,
    {
      reasonType: state.selectedOption!.reason,
      reason: state.details,
      subject: {$type: 'com.atproto.admin.defs#repoRef', did: account.did},
    },
    {
      service: 'did:web:appview.torah-test.invalid#bsky_appview',
      validateResponse: true,
      strictResponseProcessing: true,
    },
  )
})

it('does not silently turn an isolated development report into a dry run', async () => {
  Object.assign(globalThis, {__DEV__: true})
  const {result} = renderMutation()
  await act(async () => {
    await result.current.mutateAsync({subject: account, state})
  })
  await waitFor(() => expect(result.current.isSuccess).toBe(true))
  expect(mockCall).toHaveBeenCalledTimes(1)
})

it('retains the current chat subject contract and stays on the local service', async () => {
  const subject = {
    type: 'convoMessage',
    convoId: 'synthetic-convo',
    message: {id: 'synthetic-message', sender: {did: account.did}},
  } as ParsedReportSubject
  const {result} = renderMutation()
  await act(async () => {
    await result.current.mutateAsync({subject, state})
  })
  await waitFor(() => expect(result.current.isSuccess).toBe(true))
  expect(mockCall.mock.calls[0][1].subject).toEqual({
    $type: 'chat.bsky.convo.defs#messageRef',
    convoId: 'synthetic-convo',
    messageId: 'synthetic-message',
    did: account.did,
  })
  expect(mockCall.mock.calls[0][2].service).toBe(
    'did:web:appview.torah-test.invalid#bsky_appview',
  )
})

it('honors an explicitly separate local moderation service', async () => {
  env.MOD_PROXY_DID = 'did:web:moderation.torah-test.invalid'
  const {result} = renderMutation()
  await act(async () => {
    await result.current.mutateAsync({subject: account, state})
  })
  await waitFor(() => expect(result.current.isSuccess).toBe(true))
  expect(mockCall.mock.calls[0][2].service).toBe(
    'did:web:moderation.torah-test.invalid#atproto_labeler',
  )
})

it('fails before sending when an isolated AppView is a public default', async () => {
  env.BLUESKY_PROXY_DID = 'did:web:api.bsky.app'
  const {result} = renderMutation()
  await act(async () => {
    await expect(
      result.current.mutateAsync({subject: account, state}),
    ).rejects.toThrow('own configured service DID')
  })
  await waitFor(() => expect(result.current.isError).toBe(true))
  expect(mockCall).not.toHaveBeenCalled()
})

it('propagates service rejection without reporting success', async () => {
  const failure = new Error('Synthetic local service unavailable')
  mockCall.mockRejectedValue(failure)
  const {result} = renderMutation()
  await act(async () => {
    await expect(
      result.current.mutateAsync({subject: account, state}),
    ).rejects.toBe(failure)
  })
  await waitFor(() => expect(result.current.isError).toBe(true))
})

it('keeps critical local reasons in-app instead of sending the user to a public form', () => {
  const option = {
    ...state.selectedOption!,
    reason: tools.ozone.report.defs.reasonSexualNCII.value,
  }
  const local = reducer(initialState, {
    type: 'selectOption',
    option,
    localReport: true,
  })
  expect(local.selectedOption?.reason).toBe(option.reason)
  expect(local.ncii).toBeUndefined()
  expect(local.activeStepIndex1).toBe(3)
  const upstream = reducer(initialState, {type: 'selectOption', option})
  expect(upstream.ncii).toEqual({})
  expect(upstream.activeStepIndex1).toBe(2)
})
