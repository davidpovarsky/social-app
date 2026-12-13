const {withEntitlementsPlist} = require('expo/config-plugins')
const {withSharedAppGroup} = require('../sharedAppGroup')

const withAppEntitlements = config => {
  return withEntitlementsPlist(withSharedAppGroup(config), config => {
    config.modResults[
      'com.apple.developer.associated-appclip-app-identifiers'
    ] = [
      ...new Set([
        ...(config.modResults[
          'com.apple.developer.associated-appclip-app-identifiers'
        ] ?? []),
        `$(AppIdentifierPrefix)${config.ios.bundleIdentifier}.AppClip`,
      ]),
    ]
    return config
  })
}

module.exports = {withAppEntitlements}
