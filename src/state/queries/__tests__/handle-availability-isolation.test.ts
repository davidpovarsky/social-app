import {checkHandleAvailability} from '#/state/queries/handle-availability'

jest.unmock('multiformats/cid')
jest.mock('#/env', () => ({
  ...jest.requireActual('#/env'),
  TORAH_ISOLATED_NETWORK: true,
}))
jest.mock('#/lib/constants', () => ({
  DEFAULT_SERVICE: 'https://pds.torah-test.invalid',
  BSKY_SERVICE: 'https://pds.torah-test.invalid',
  BSKY_SERVICE_DID: 'did:web:pds.torah-test.invalid',
  PUBLIC_BSKY_SERVICE: 'https://public.test.invalid',
}))
jest.mock('#/logger', () => ({logger: {debug: jest.fn()}}))
jest.mock('#/analytics', () => ({useAnalytics: () => ({metric: jest.fn()})}))
jest.mock('#/analytics/identifiers', () => ({
  getDeviceId: () => 'synthetic-device',
  getSessionId: () => 'synthetic-session',
}))
const mockPublicCall = jest.fn()
jest.mock('#/state/session/clients', () => ({
  getPublicAppviewClient: () => ({call: mockPublicCall}),
}))

const host = 'https://pds.torah-test.invalid'
const serviceDid = 'did:web:pds.torah-test.invalid'
const handle = 'alice.torah-test.invalid'
const did = 'did:plc:abcdefghijklmnopqrstuvwx'
const env = jest.requireMock('#/env') as {TORAH_ISOLATED_NETWORK: boolean}
const actualFetch = global.fetch
const mockFetch = jest.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>()

function response(value: unknown, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: {'content-type': 'application/json'},
  })
}

function inputUrl(input: Parameters<typeof fetch>[0]) {
  return typeof input === 'string'
    ? input
    : input instanceof URL
      ? input.href
      : input.url
}

function describe() {
  return {
    did,
    handle,
    didDoc: {
      id: did,
      alsoKnownAs: ['at://' + handle],
      service: [
        {
          id: '#atproto_pds',
          type: 'AtprotoPersonalDataServer',
          serviceEndpoint: host,
        },
      ],
    },
    collections: ['app.bsky.actor.profile'],
    handleIsCorrect: true,
  }
}

function expectLocalLookup() {
  expect(mockFetch).toHaveBeenCalledTimes(1)
  const [input, init] = mockFetch.mock.calls[0]
  const url = new URL(inputUrl(input))
  expect(url.origin).toBe(host)
  expect(url.pathname).toBe('/xrpc/com.atproto.repo.describeRepo')
  expect([...url.searchParams.entries()]).toEqual([['repo', handle]])
  const headers = new Headers(init?.headers)
  for (const name of [
    'authorization',
    'atproto-proxy',
    'atproto-accept-labelers',
    'x-atproto-device-id',
    'x-atproto-session-id',
  ]) {
    expect(headers.has(name)).toBe(false)
  }
  expect(mockPublicCall).not.toHaveBeenCalled()
}

beforeEach(() => {
  env.TORAH_ISOLATED_NETWORK = true
  mockFetch.mockReset()
  mockPublicCall.mockReset()
  global.fetch = mockFetch
})

afterEach(() => {
  global.fetch = actualFetch
})

it('checks an occupied local handle without sending signup email or birthdate', async () => {
  mockFetch.mockResolvedValue(response(describe()))
  await expect(
    checkHandleAvailability(handle, serviceDid, {
      email: 'synthetic@example.invalid',
      birthDate: '2000-01-15T00:00:00.000Z',
    }),
  ).resolves.toEqual({available: false})
  expectLocalLookup()
})

it('reports an absent local repository as available while leaving registration authoritative', async () => {
  mockFetch.mockResolvedValue(
    response({error: 'RepoNotFound', message: 'No local repository'}, 400),
  )
  await expect(
    checkHandleAvailability(handle, serviceDid, {}),
  ).resolves.toEqual({
    available: true,
  })
  expectLocalLookup()
})

it.each(['RepoDeactivated', 'RepoTakendown'])(
  'keeps the handle unavailable for %s',
  async error => {
    mockFetch.mockResolvedValue(response({error, message: 'Unavailable'}, 400))
    await expect(
      checkHandleAvailability(handle, serviceDid, {}),
    ).resolves.toEqual({available: false})
    expectLocalLookup()
  },
)

it.each(['UNKNOWN', 'did:web:unrelated.test.invalid'])(
  'rejects an unconfigured service %s before network I/O',
  async other => {
    await expect(checkHandleAvailability(handle, other, {})).rejects.toThrow(
      'configured Torah Social server',
    )
    expect(mockFetch).not.toHaveBeenCalled()
    expect(mockPublicCall).not.toHaveBeenCalled()
  },
)

it.each([
  [401, 'AuthMissing'],
  [403, 'Forbidden'],
  [429, 'RateLimitExceeded'],
  [503, 'UpstreamFailure'],
  [400, 'InvalidRequest'],
] as const)(
  'does not turn %s %s into an available handle',
  async (status, error) => {
    mockFetch.mockResolvedValue(
      response({error, message: 'Synthetic failure'}, status),
    )
    await expect(
      checkHandleAvailability(handle, serviceDid, {}),
    ).rejects.toMatchObject({status})
    expectLocalLookup()
  },
)

it('does not turn a connection failure into an available handle', async () => {
  mockFetch.mockRejectedValue(new TypeError('Network request failed'))
  await expect(checkHandleAvailability(handle, serviceDid, {})).rejects.toThrow(
    'Network request failed',
  )
  expectLocalLookup()
})

it('preserves upstream entryway availability outside isolated mode', async () => {
  env.TORAH_ISOLATED_NETWORK = false
  mockFetch.mockResolvedValue(
    response({
      handle,
      result: {
        $type: 'com.atproto.temp.checkHandleAvailability#resultAvailable',
      },
    }),
  )
  await expect(
    checkHandleAvailability(handle, serviceDid, {}),
  ).resolves.toEqual({
    available: true,
  })
  expect(new URL(inputUrl(mockFetch.mock.calls[0][0])).pathname).toBe(
    '/xrpc/com.atproto.temp.checkHandleAvailability',
  )
})

it('preserves upstream unavailable suggestions outside isolated mode', async () => {
  env.TORAH_ISOLATED_NETWORK = false
  const suggestions = [
    {handle: 'alice2.torah-test.invalid', method: 'synthetic'},
  ]
  mockFetch.mockResolvedValue(
    response({
      handle,
      result: {
        $type: 'com.atproto.temp.checkHandleAvailability#resultUnavailable',
        suggestions,
      },
    }),
  )
  await expect(
    checkHandleAvailability(handle, serviceDid, {}),
  ).resolves.toEqual({
    available: false,
    suggestions,
  })
})

it('preserves normal third-party public resolution outside isolated mode', async () => {
  env.TORAH_ISOLATED_NETWORK = false
  mockFetch.mockResolvedValue(response({did}))
  await expect(
    checkHandleAvailability(handle, 'did:web:another.example', {}),
  ).resolves.toEqual({available: false})
  expect(new URL(inputUrl(mockFetch.mock.calls[0][0])).origin).toBe(
    'https://public.test.invalid',
  )
})
