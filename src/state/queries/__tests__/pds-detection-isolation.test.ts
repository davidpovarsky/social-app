import {resolvePdsForIdentifier} from '#/state/queries/pds-detection'

jest.unmock('multiformats/cid')
jest.mock('#/env', () => ({
  ...jest.requireActual('#/env'),
  TORAH_ISOLATED_NETWORK: true,
}))
jest.mock('#/lib/constants', () => ({
  DEFAULT_SERVICE: 'https://pds.torah-test.invalid',
}))
jest.mock('#/logger', () => ({logger: {debug: jest.fn()}}))
jest.mock('#/analytics/identifiers', () => ({
  getDeviceId: () => 'synthetic-device',
  getSessionId: () => 'synthetic-session',
}))
const mockPublicCall = jest.fn()
jest.mock('#/state/session/clients', () => ({
  getPublicAppviewClient: () => ({call: mockPublicCall}),
}))

const did = 'did:plc:abcdefghijklmnopqrstuvwx'
const host = 'https://pds.torah-test.invalid'
const handle = 'alice.torah-test.invalid'
const env = jest.requireMock('#/env') as {TORAH_ISOLATED_NETWORK: boolean}
const actualFetch = global.fetch
const mockFetch = jest.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>()

function inputUrl(input: Parameters<typeof fetch>[0]): string {
  if (typeof input === 'string') return input
  return input instanceof URL ? input.href : input.url
}

function doc(endpoint = host) {
  return {
    id: did,
    alsoKnownAs: ['at://' + handle],
    service: [
      {
        id: '#atproto_pds',
        type: 'AtprotoPersonalDataServer',
        serviceEndpoint: endpoint,
      },
    ],
  }
}
function response(value: unknown, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: {'content-type': 'application/json'},
  })
}
function describe(overrides: Record<string, unknown> = {}) {
  return {
    did,
    handle,
    didDoc: doc(),
    collections: ['app.bsky.actor.profile'],
    handleIsCorrect: true,
    ...overrides,
  }
}

beforeEach(() => {
  env.TORAH_ISOLATED_NETWORK = true
  mockFetch.mockReset()
  mockPublicCall.mockReset()
  mockPublicCall.mockResolvedValue({did})
  global.fetch = mockFetch
})
afterEach(() => {
  global.fetch = actualFetch
})

it.each([handle, ' @ALICE.TORAH-TEST.INVALID ', did])(
  'resolves %s only through the configured PDS and verifies its local repository document',
  async identifier => {
    mockFetch.mockImplementation(input =>
      Promise.resolve(
        response(inputUrl(input).startsWith(host + '/') ? describe() : doc()),
      ),
    )
    await expect(resolvePdsForIdentifier(identifier)).resolves.toEqual({
      did,
      pdsUrl: host,
    })
    expect(mockFetch).toHaveBeenCalledTimes(1)
    const [input, init] = mockFetch.mock.calls[0]
    const url = new URL(inputUrl(input))
    expect(url.origin).toBe(host)
    expect(url.pathname).toBe('/xrpc/com.atproto.repo.describeRepo')
    expect(url.searchParams.get('repo')).toBe(
      identifier.trim().toLowerCase().replace(/^@/, ''),
    )
    expect(init?.method ?? 'GET').toBe('GET')
    const headers = new Headers(init?.headers)
    expect(headers.has('authorization')).toBe(false)
    expect(headers.has('atproto-proxy')).toBe(false)
    expect(headers.has('atproto-accept-labelers')).toBe(false)
    expect(headers.has('x-atproto-device-id')).toBe(false)
    expect(mockPublicCall).not.toHaveBeenCalled()
  },
)

it.each([
  [
    'different document DID',
    {didDoc: {...doc(), id: 'did:plc:bbbbbbbbbbbbbbbbbbbbbbbb'}},
  ],
  ['different current handle', {handle: 'bob.torah-test.invalid'}],
  ['unverified handle', {handleIsCorrect: false}],
  ['missing PDS service', {didDoc: {id: did}}],
  [
    'different PDS endpoint',
    {didDoc: doc('https://pds.other-network.invalid')},
  ],
] as const)(
  'fails closed for %s without following its identity links',
  async (_name, overrides) => {
    mockFetch.mockResolvedValue(response(describe(overrides)))
    await expect(resolvePdsForIdentifier(handle)).rejects.toThrow(
      'Could not verify the account on the configured Torah Social server',
    )
    expect(mockFetch).toHaveBeenCalledTimes(1)
    expect(mockPublicCall).not.toHaveBeenCalled()
  },
)

it('returns no identity for an absent local repository without querying the public directory', async () => {
  mockFetch.mockResolvedValue(
    response({error: 'RepoNotFound', message: 'No local repository'}, 400),
  )
  await expect(resolvePdsForIdentifier(handle)).resolves.toBeNull()
  expect(mockFetch).toHaveBeenCalledTimes(1)
  expect(mockPublicCall).not.toHaveBeenCalled()
})

it('propagates a real transport failure so sign-in cannot treat it as an unknown account', async () => {
  mockFetch.mockRejectedValue(new TypeError('Network request failed'))
  await expect(resolvePdsForIdentifier(handle)).rejects.toThrow(
    'Network request failed',
  )
  expect(mockFetch).toHaveBeenCalledTimes(1)
  expect(mockPublicCall).not.toHaveBeenCalled()
})

it.each([429, 503])(
  'propagates service status %s instead of treating it as an absent account',
  async status => {
    mockFetch.mockResolvedValue(
      response(
        {error: 'UpstreamFailure', message: 'Synthetic unavailable service'},
        status,
      ),
    )
    await expect(resolvePdsForIdentifier(handle)).rejects.toMatchObject({
      status,
    })
    expect(mockFetch).toHaveBeenCalledTimes(1)
    expect(mockPublicCall).not.toHaveBeenCalled()
  },
)

it('requires the exact DID when the user enters a DID directly', async () => {
  mockFetch.mockResolvedValue(response(describe()))
  await expect(
    resolvePdsForIdentifier('did:plc:bbbbbbbbbbbbbbbbbbbbbbbb'),
  ).rejects.toThrow(
    'Could not verify the account on the configured Torah Social server',
  )
  expect(mockFetch).toHaveBeenCalledTimes(1)
})

it('retains normal upstream DID discovery outside isolated mode', async () => {
  env.TORAH_ISOLATED_NETWORK = false
  mockFetch.mockResolvedValue(response(doc('https://account.example.com')))
  await expect(resolvePdsForIdentifier(handle)).resolves.toEqual({
    did,
    pdsUrl: 'https://account.example.com',
  })
  expect(mockPublicCall).toHaveBeenCalledTimes(1)
  expect(inputUrl(mockFetch.mock.calls[0][0])).toBe(
    'https://plc.directory/' + did,
  )
})
