/* eslint-disable import/no-nodejs-modules -- Config plugin tests run in Node. */
const XcodeProject = require('xcode/lib/pbxProject')

const notifications = require('./notificationsExtension/withXcodeTarget')
const share = require('./shareExtension/withXcodeTarget')
const clip = require('./starterPackAppClipExtension/withXcodeTarget')

jest.mock('expo/config-plugins', () => ({
  ...jest.requireActual('expo/config-plugins'),
  withXcodeProject: (config, action) => action(config),
}))

const targets = [
  ['notification extension', notifications.withXcodeTarget, 'BlueskyNSE'],
  ['share extension', share.withXcodeTarget, 'Share-with-Bluesky'],
  ['App Clip', clip.withXcodeTarget, 'BlueskyClip'],
]

/** A small project fixture using the installed xcode target-attribute method. */
function createProject(targetName) {
  const target = {uuid: 'EXTENSION_TARGET', pbxNativeTarget: {}}
  const configurations = {
    MAIN_DEBUG: {
      buildSettings: {
        PRODUCT_NAME: '"MainApp"',
        DEVELOPMENT_TEAM: 'MAIN_TEAM',
        CODE_SIGN_STYLE: 'Manual',
      },
    },
    OTHER_RELEASE: {
      buildSettings: {
        PRODUCT_NAME: '"OtherExtension"',
        DEVELOPMENT_TEAM: 'OTHER_TEAM',
        CUSTOM_SETTING: 'keep',
      },
    },
    EXTENSION_DEBUG: {buildSettings: {PRODUCT_NAME: `"${targetName}"`}},
    EXTENSION_RELEASE: {buildSettings: {PRODUCT_NAME: `"${targetName}"`}},
  }
  const attributes = {
    TargetAttributes: {
      MAIN_TARGET: {DevelopmentTeam: 'MAIN_TEAM', ProvisioningStyle: 'Manual'},
      OTHER_TARGET: {DevelopmentTeam: 'OTHER_TEAM', CustomAttribute: 'keep'},
    },
  }
  const project = {
    addTarget: jest.fn(() => target),
    addBuildPhase: jest.fn(),
    pbxCreateGroup: jest.fn(() => 'EXTENSION_GROUP'),
    addPbxGroup: jest.fn(() => ({uuid: 'EXTENSION_GROUP'})),
    addFile: jest.fn(),
    addSourceFile: jest.fn(),
    addResourceFile: jest.fn(),
    addToPbxGroup: jest.fn(),
    pbxXCBuildConfigurationSection: () => ({
      ...configurations,
      EXTENSION_DEBUG_comment: 'Debug',
      EXTENSION_RELEASE_comment: 'Release',
    }),
    addTargetAttribute: XcodeProject.prototype.addTargetAttribute,
    addTargetDependency: jest.fn(),
    getFirstTarget: () => ({uuid: 'MAIN_TARGET'}),
    getFirstProject: () => ({
      firstProject: {attributes, mainGroup: 'MAIN_GROUP'},
    }),
    hash: {project: {objects: {}}},
  }
  return {project, configurations, attributes}
}

describe.each(targets)(
  '%s signing configuration',
  (_name, withTarget, targetName) => {
    it.each([
      ['configured team', 'TESTTEAM42'],
      ['no configured team', undefined],
    ])(
      'uses only the %s and leaves unrelated targets unchanged',
      (_description, appleTeamId) => {
        const {project, configurations, attributes} = createProject(targetName)
        const originalOtherSettings = JSON.stringify({
          main: configurations.MAIN_DEBUG,
          other: configurations.OTHER_RELEASE,
          mainAttributes: attributes.TargetAttributes.MAIN_TARGET,
          otherAttributes: attributes.TargetAttributes.OTHER_TARGET,
        })
        const config = {
          name: 'Test App',
          slug: 'test-app',
          version: '1.2.3',
          ios: {
            bundleIdentifier: 'com.example.testapp',
            supportsTablet: true,
            appleTeamId,
            buildNumber: '23',
          },
          modResults: project,
        }

        withTarget(config, {
          extensionName: targetName,
          targetName,
          controllerName: 'Controller',
          soundFiles: [],
        })

        for (const name of ['EXTENSION_DEBUG', 'EXTENSION_RELEASE']) {
          const settings = configurations[name].buildSettings
          expect(settings.DEVELOPMENT_TEAM).toBe(appleTeamId)
          expect(settings.CODE_SIGN_STYLE).toBe('Automatic')
          expect(settings.TARGETED_DEVICE_FAMILY).toBe('"1,2"')
        }
        expect(attributes.TargetAttributes.EXTENSION_TARGET).toEqual(
          appleTeamId ? {DevelopmentTeam: appleTeamId} : undefined,
        )
        expect(attributes.TargetAttributes).not.toHaveProperty('undefined')
        expect(
          JSON.stringify({
            main: configurations.MAIN_DEBUG,
            other: configurations.OTHER_RELEASE,
            mainAttributes: attributes.TargetAttributes.MAIN_TARGET,
            otherAttributes: attributes.TargetAttributes.OTHER_TARGET,
          }),
        ).toBe(originalOtherSettings)
      },
    )
  },
)
