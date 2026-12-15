import {type app} from '#/lexicons'
import {withOptimisticProfileFollows} from '#/torah-social/follow-shadow'

const FIRST_DID = 'did:plc:aaaaaaaaaaaaaaaaaaaaaaaa'
const SECOND_DID = 'did:plc:bbbbbbbbbbbbbbbbbbbbbbbb'
const FOLLOW_URI =
  'at://did:plc:cccccccccccccccccccccccc/app.bsky.graph.follow/example'
const profiles: app.bsky.actor.defs.ProfileView[] = [
  {did: FIRST_DID, handle: 'first.torah.test'},
  {did: SECOND_DID, handle: 'second.torah.test'},
]

describe('suggested account follow shadows', () => {
  it('shows pending state until the server returns confirmed follow URIs', async () => {
    const states = new Map<string, string | undefined>()
    let confirm!: (uris: Map<string, string>) => void
    const write = new Promise<Map<string, string>>(resolve => {
      confirm = resolve
    })
    const completion = withOptimisticProfileFollows(
      profiles,
      () => write,
      (did, uri) => states.set(did, uri),
    )

    expect([...states.values()]).toEqual(['pending', 'pending'])
    const uris = new Map([
      [FIRST_DID, FOLLOW_URI],
      [SECOND_DID, FOLLOW_URI + '-second'],
    ])
    confirm(uris)

    await expect(completion).resolves.toBe(uris)
    expect(states).toEqual(uris)
    expect(profiles.every(profile => !profile.viewer)).toBe(true)
  })

  it('clears every pending follow if the write fails and preserves the error', async () => {
    const states = new Map<string, string | undefined>()
    let reject!: (error: Error) => void
    const write = new Promise<Map<string, string>>((_resolve, fail) => {
      reject = fail
    })
    const completion = withOptimisticProfileFollows(
      profiles,
      () => write,
      (did, uri) => states.set(did, uri),
    )
    const error = new Error('The selected account write failed')

    expect([...states.values()]).toEqual(['pending', 'pending'])
    reject(error)

    await expect(completion).rejects.toBe(error)
    expect(states).toEqual(
      new Map([
        [FIRST_DID, undefined],
        [SECOND_DID, undefined],
      ]),
    )
  })

  it('restores a previously confirmed follow without changing the cached profile', async () => {
    const followed: app.bsky.actor.defs.ProfileView = {
      ...profiles[0],
      viewer: {following: FOLLOW_URI},
    }
    const states = new Map<string, string | undefined>()

    await expect(
      withOptimisticProfileFollows(
        [followed],
        () => Promise.reject(new Error('The response was interrupted')),
        (did, uri) => states.set(did, uri),
      ),
    ).rejects.toThrow('The response was interrupted')

    expect(states.get(FIRST_DID)).toBe(FOLLOW_URI)
    expect(followed.viewer?.following).toBe(FOLLOW_URI)
  })

  it('does not leave pending state for a selected account omitted from the result', async () => {
    const states = new Map<string, string | undefined>()

    await withOptimisticProfileFollows(
      profiles,
      () => Promise.resolve(new Map([[FIRST_DID, FOLLOW_URI]])),
      (did, uri) => states.set(did, uri),
    )

    expect(states.get(FIRST_DID)).toBe(FOLLOW_URI)
    expect(states.get(SECOND_DID)).toBeUndefined()
  })
})
