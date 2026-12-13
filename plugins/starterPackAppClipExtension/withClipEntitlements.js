const {withInfoPlist} = require('expo/config-plugins')
const plist = require('@expo/plist')
const path = require('path')
const fs = require('fs')
const {getExtensionEntitlements} = require('../sharedAppGroup')

const withClipEntitlements = (config, {targetName}) => {
  return withInfoPlist(config, config => {
    const entitlementsPath = path.join(
      config.modRequest.platformProjectRoot,
      targetName,
      `${targetName}.entitlements`,
    )

    const appClipEntitlements = getExtensionEntitlements(config, targetName, {
      'com.apple.developer.parent-application-identifiers': [
        `$(AppIdentifierPrefix)${config.ios.bundleIdentifier}`,
      ],
      'com.apple.developer.associated-domains': config.ios.associatedDomains,
    })

    fs.mkdirSync(path.dirname(entitlementsPath), {
      recursive: true,
    })
    fs.writeFileSync(entitlementsPath, plist.default.build(appClipEntitlements))

    return config
  })
}

module.exports = {withClipEntitlements}
