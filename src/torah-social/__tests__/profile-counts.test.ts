import {type app} from '#/lexicons'
import {getFollowerCountShadow} from '#/torah-social/profile-counts'

const FOLLOW_URI =
  'at://did:plc:aaaaaaaaaaaaaaaaaaaaaaaa/app.bsky.graph.follow/example'

function profile(
  followersCount = 0,
  following?: typeof FOLLOW_URI,
): app.bsky.actor.defs.ProfileViewDetailed {
  return {
    did: 'did:plc:bbbbbbbbbbbbbbbbbbbbbbbb',
    handle: 'reader.torah.test',
    followersCount,
    viewer: {following},
  }
}

describe('optimistic profile follower count', () => {
  it('increments immediately for a pending follow', () => {
    expect(
      getFollowerCountShadow(profile(), {followingUri: 'pending'}),
    ).toEqual({followersCount: 1})
  })

  it('does not add another follower when a pending follow is confirmed', () => {
    const original = profile(8)

    expect(getFollowerCountShadow(original, {followingUri: 'pending'})).toEqual(
      {followersCount: 9},
    )
    expect(
      getFollowerCountShadow(original, {followingUri: FOLLOW_URI}),
    ).toEqual({followersCount: 9})
    expect(
      getFollowerCountShadow(original, {followingUri: FOLLOW_URI}),
    ).toEqual({followersCount: 9})
    expect(original.followersCount).toBe(8)
    expect(original.viewer?.following).toBeUndefined()
  })

  it('restores the original count when following fails', () => {
    const original = profile(8)

    expect(getFollowerCountShadow(original, {followingUri: 'pending'})).toEqual(
      {followersCount: 9},
    )
    expect(getFollowerCountShadow(original, {followingUri: undefined})).toEqual(
      {followersCount: 8},
    )
  })

  it('decrements immediately when unfollowing', () => {
    expect(
      getFollowerCountShadow(profile(8, FOLLOW_URI), {
        followingUri: undefined,
      }),
    ).toEqual({followersCount: 7})
  })

  it('restores the original count when unfollowing fails', () => {
    const original = profile(8, FOLLOW_URI)

    expect(getFollowerCountShadow(original, {followingUri: undefined})).toEqual(
      {followersCount: 7},
    )
    expect(
      getFollowerCountShadow(original, {followingUri: FOLLOW_URI}),
    ).toEqual({followersCount: 8})
  })

  it('does not apply the change twice after a cache refresh', () => {
    expect(
      getFollowerCountShadow(profile(9, FOLLOW_URI), {
        followingUri: FOLLOW_URI,
      }),
    ).toEqual({followersCount: 9})
    expect(
      getFollowerCountShadow(profile(8), {followingUri: undefined}),
    ).toEqual({followersCount: 8})
  })

  it('does not let a stale zero count become negative', () => {
    expect(
      getFollowerCountShadow(profile(0, FOLLOW_URI), {
        followingUri: undefined,
      }),
    ).toEqual({followersCount: 0})
  })

  it('preserves profiles without a following viewer state', () => {
    const {viewer: _viewer, ...original} = profile(2)

    expect(getFollowerCountShadow(original, {followingUri: 'pending'})).toEqual(
      {followersCount: 3},
    )
  })

  it('does not add a count to summary profiles', () => {
    const {followersCount: _count, ...summary} = profile()

    expect(getFollowerCountShadow(summary, {followingUri: 'pending'})).toEqual(
      {},
    )
    expect(
      getFollowerCountShadow(
        {...summary, followersCount: undefined},
        {followingUri: 'pending'},
      ),
    ).toEqual({})
  })

  it('leaves the count untouched when the shadow has no follow change', () => {
    expect(getFollowerCountShadow(profile(8, FOLLOW_URI), {})).toEqual({})
  })
})
