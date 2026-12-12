import {type Client} from '@atproto/lex'

jest.mock('#/state/events', () => ({
  emitNetworkConfirmed: jest.fn(),
  emitNetworkLost: jest.fn(),
}))
jest.mock('#/analytics/identifiers', () => ({
  getDeviceId: () => 'synthetic-device',
  getSessionId: () => 'synthetic-session',
}))

const local = 'did:web:appview.torah-test.invalid'
const separate = 'did:web:chat.torah-test.invalid'

afterEach(() => {
  jest.dontMock('#/env')
})

it.each([
  [true, local, `${local}#bsky_appview`],
  [true, separate, `${separate}#bsky_chat`],
  [false, local, `${local}#bsky_chat`],
] as const)(
  'emits the actual client header for isolated=%s and chat=%s',
  async (isolated, chatDid, expected) => {
    const fetchHandler = jest.fn((_path: string, _init: RequestInit) =>
      Promise.resolve(
        new Response(JSON.stringify({convos: []}), {
          status: 200,
          headers: {'content-type': 'application/json'},
        }),
      ),
    )
    let client!: Client
    let listConvos!: typeof import('#/lexicons').chat.bsky.convo.listConvos.main
    jest.isolateModules(() => {
      jest.doMock('#/env', () => ({
        ...jest.requireActual('#/env'),
        TORAH_ISOLATED_NETWORK: isolated,
        BLUESKY_PROXY_DID: local,
        CHAT_PROXY_DID: chatDid,
      }))
      const {buildChatClient} =
        require('../clients') as typeof import('../clients')
      listConvos = (require('#/lexicons') as typeof import('#/lexicons')).chat
        .bsky.convo.listConvos.main
      client = buildChatClient({
        did: 'did:plc:abcdefghijklmnopqrstuvwx',
        fetchHandler,
      })
    })
    await client.call(listConvos, {})
    const call = fetchHandler.mock.calls[0]
    expect(String(call[0])).toContain('/xrpc/chat.bsky.convo.listConvos')
    const headers = new Headers(call[1].headers)
    expect(headers.get('atproto-proxy')).toBe(expected)
    expect(headers.get('x-atproto-device-id')).toBe('synthetic-device')
    expect(fetchHandler).toHaveBeenCalledTimes(1)
  },
)
