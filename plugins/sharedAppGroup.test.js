/* eslint-disable import/no-nodejs-modules -- Config plugin tests run in Node. */
const fs = require('fs')
const path = require('path')
const plist = require('@expo/plist').default

const createAppConfig = require('../app.config')
const {getSharedAppGroup} = require('./sharedAppGroup')

const groupKey = 'com.apple.security.application-groups'
const infoKey = 'SharedAppGroup'
const plugins = [
  [
    'BlueskyNSE',
    'notificationsExtension',
    'withExtensionEntitlements',
    'withExtensionInfoPlist',
  ],
  [
    'Share-with-Bluesky',
    'shareExtension',
    'withExtensionEntitlements',
    'withExtensionInfoPlist',
  ],
  [
    'BlueskyClip',
    'starterPackAppClipExtension',
    'withClipEntitlements',
    'withClipInfoPlist',
  ],
]

jest.mock('fs', () => ({
  ...jest.requireActual('fs'),
  mkdirSync: jest.fn(),
  writeFileSync: jest.fn(),
}))

/** Execute a registered Expo mod with its real config-plugin composition. */
async function runMod(config, name, results) {
  const action = config.mods?.ios?.[name]
  if (!action) return results
  const output = await action({
    ...config,
    modRawConfig: config,
    modResults: results,
    modRequest: {
      projectRoot: path.resolve(__dirname, '..'),
      platformProjectRoot: '/project/ios',
      platform: 'ios',
      modName: name,
      introspect: false,
    },
  })
  return output.modResults
}

function makeConfig(group, targetName) {
  return {
    name: 'Test App',
    slug: 'test-app',
    scheme: 'testapp',
    version: '1.2.3',
    ios: {
      bundleIdentifier: 'com.example.testapp',
      associatedDomains: ['applinks:example.test'],
      infoPlist: {[infoKey]: group, ExistingMainInfo: 'keep'},
      entitlements: {
        [groupKey]: [group, 'group.example.additional'],
        'com.apple.developer.usernotifications.communication': true,
      },
    },
    extra: {
      eas: {
        build: {
          experimental: {
            ios: {
              appExtensions: [
                {
                  targetName,
                  entitlements: {
                    [groupKey]: [group, 'group.example.extension'],
                    'com.apple.developer.usernotifications.communication': true,
                  },
                },
              ],
            },
          },
        },
      },
    },
  }
}

describe.each(plugins)(
  '%s shared App Group',
  (targetName, directory, entitlementPlugin, infoPlugin) => {
    beforeEach(() => jest.clearAllMocks())

    it.each(['group.com.davidpovarsky.torahsocial', 'group.app.bsky'])(
      'keeps %s consistent in main and extension configuration',
      async group => {
        const original = makeConfig(group, targetName)
        const {withAppEntitlements} = require(
          `./${directory}/withAppEntitlements`,
        )
        const extensionEntitlements = require(
          `./${directory}/${entitlementPlugin}`,
        )[entitlementPlugin]
        const extensionInfo = require(`./${directory}/${infoPlugin}`)[
          infoPlugin
        ]
        const options = {extensionName: targetName, targetName}
        let config = withAppEntitlements(original)
        config = extensionEntitlements(config, options)
        config = extensionInfo(config, options)

        const mainEntitlements = await runMod(config, 'entitlements', {
          ...original.ios.entitlements,
          [groupKey]: [
            ...original.ios.entitlements[groupKey],
            'group.preexisting',
          ],
          'custom.entitlement': true,
          'com.apple.developer.associated-appclip-app-identifiers': [
            '$(AppIdentifierPrefix)com.example.otherclip',
          ],
        })
        const mainInfo = await runMod(config, 'infoPlist', {
          ...original.ios.infoPlist,
        })
        const entitlementsWrite = fs.writeFileSync.mock.calls.find(([file]) =>
          file.endsWith('.entitlements'),
        )
        const infoWrite = fs.writeFileSync.mock.calls.find(([file]) =>
          file.endsWith('/Info.plist'),
        )
        const extension = plist.parse(entitlementsWrite[1])
        const extensionPlist = plist.parse(infoWrite[1])

        expect(mainEntitlements[groupKey]).toEqual([
          group,
          'group.example.additional',
          'group.preexisting',
        ])
        expect(mainEntitlements['custom.entitlement']).toBe(true)
        expect(
          mainEntitlements[
            'com.apple.developer.usernotifications.communication'
          ],
        ).toBe(true)
        expect(mainInfo[infoKey]).toBe(group)
        expect(mainInfo.ExistingMainInfo).toBe('keep')
        expect(extension[groupKey]).toEqual([group, 'group.example.extension'])
        expect(
          extension['com.apple.developer.usernotifications.communication'],
        ).toBe(true)
        expect(extensionPlist[infoKey]).toBe(group)
        if (targetName === 'BlueskyClip') {
          expect(
            mainEntitlements[
              'com.apple.developer.associated-appclip-app-identifiers'
            ],
          ).toEqual([
            '$(AppIdentifierPrefix)com.example.otherclip',
            '$(AppIdentifierPrefix)com.example.testapp.AppClip',
          ])
          expect(
            extension['com.apple.developer.parent-application-identifiers'],
          ).toEqual(['$(AppIdentifierPrefix)com.example.testapp'])
          expect(extension['com.apple.developer.associated-domains']).toEqual([
            'applinks:example.test',
          ])
        }
      },
    )
  },
)

it('derives the runtime key from a single explicitly declared upstream group', async () => {
  const {
    withAppEntitlements,
  } = require('./notificationsExtension/withAppEntitlements')
  const config = {
    name: 'Bluesky',
    slug: 'bluesky',
    ios: {
      entitlements: {[groupKey]: ['group.app.bsky']},
    },
  }
  const info = await runMod(withAppEntitlements(config), 'infoPlist', {})
  expect(info[infoKey]).toBe('group.app.bsky')
})

it.each([
  ['missing group', {}],
  [
    'ambiguous groups',
    {entitlements: {[groupKey]: ['group.one', 'group.two']}},
  ],
  [
    'undeclared selection',
    {
      entitlements: {[groupKey]: ['group.one']},
      infoPlist: {[infoKey]: 'group.other'},
    },
  ],
  ['non-array groups', {entitlements: {[groupKey]: 'group.one'}}],
  ['invalid identifier', {entitlements: {[groupKey]: ['not-an-app-group']}}],
])(
  'rejects %s instead of opening a different shared container',
  (_name, ios) => {
    expect(() => getSharedAppGroup({ios})).toThrow()
  },
)

it.each([true, false])(
  'preserves App Clip inclusion for isolation=%s',
  isolated => {
    const original = process.env.EXPO_PUBLIC_TORAH_ISOLATED_NETWORK
    try {
      process.env.EXPO_PUBLIC_TORAH_ISOLATED_NETWORK = String(isolated)
      const config = createAppConfig({
        name: 'Torah Social',
        slug: 'torah-social',
      }).expo
      expect(
        config.plugins.includes(
          './plugins/starterPackAppClipExtension/withStarterPackAppClip.js',
        ),
      ).toBe(!isolated)
      expect(
        config.extra.eas.build.experimental.ios.appExtensions.some(
          extension => extension.targetName === 'BlueskyClip',
        ),
      ).toBe(!isolated)
    } finally {
      if (original === undefined)
        delete process.env.EXPO_PUBLIC_TORAH_ISOLATED_NETWORK
      else process.env.EXPO_PUBLIC_TORAH_ISOLATED_NETWORK = original
    }
  },
)

it('uses the same explicit App Group for main, widgets and EAS extensions', () => {
  const config = createAppConfig({
    name: 'Torah Social',
    slug: 'torah-social',
  }).expo
  const group = config.ios.entitlements[groupKey][0]
  expect(config.ios.infoPlist[infoKey]).toBe(group)
  const widget = config.plugins.find(
    plugin => Array.isArray(plugin) && plugin[0] === 'expo-widgets',
  )
  expect(widget[1].groupIdentifier).toBe(group)
  for (const extension of config.extra.eas.build.experimental.ios
    .appExtensions) {
    expect(extension.entitlements[groupKey]).toEqual([group])
  }
})
