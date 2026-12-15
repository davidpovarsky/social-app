import {
  BSKY_APP_ACCOUNT_DID,
  DISCOVER_SAVED_FEED,
  TIMELINE_SAVED_FEED,
  VIDEO_SAVED_FEED,
} from '#/lib/constants'
import {getOnboardingDefaults} from '#/torah-social/onboarding'

describe('onboarding network defaults', () => {
  it('creates no automatic public follow in an isolated network', () => {
    const defaults = getOnboardingDefaults({isolatedNetwork: true})

    expect(defaults.followDids).toEqual([])
    expect(defaults.feeds).toEqual([TIMELINE_SAVED_FEED])
  })

  it('preserves the upstream defaults outside an isolated network', () => {
    const defaults = getOnboardingDefaults({isolatedNetwork: false})

    expect(defaults.followDids).toEqual([BSKY_APP_ACCOUNT_DID])
    expect(defaults.feeds).toEqual([
      DISCOVER_SAVED_FEED,
      TIMELINE_SAVED_FEED,
      VIDEO_SAVED_FEED,
    ])
  })

  it('preserves explicitly selected starter-pack accounts in isolation', () => {
    const starterPackDids = [
      'did:plc:aaaaaaaaaaaaaaaaaaaaaaaa',
      'did:plc:bbbbbbbbbbbbbbbbbbbbbbbb',
    ]
    const defaults = getOnboardingDefaults({
      isolatedNetwork: true,
      starterPackDids,
    })

    expect(defaults.followDids).toEqual(starterPackDids)
    expect(defaults.followDids).not.toContain(BSKY_APP_ACCOUNT_DID)
    expect(defaults.followDids).not.toBe(starterPackDids)
  })

  it('keeps starter-pack follows after the upstream automatic account', () => {
    const starterPackDids = ['did:plc:cccccccccccccccccccccccc']
    const defaults = getOnboardingDefaults({
      isolatedNetwork: false,
      starterPackDids,
    })

    expect(defaults.followDids).toEqual([
      BSKY_APP_ACCOUNT_DID,
      ...starterPackDids,
    ])
    expect(starterPackDids).toEqual(['did:plc:cccccccccccccccccccccccc'])
  })
})
