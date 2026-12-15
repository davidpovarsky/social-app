const {withInfoPlist} = require('expo/config-plugins')
const plist = require('@expo/plist')
const path = require('path')
const fs = require('fs')
const {getExtensionEntitlements} = require('../sharedAppGroup')

const withExtensionEntitlements = (config, {extensionName}) => {
  return withInfoPlist(config, config => {
    const extensionEntitlementsPath = path.join(
      config.modRequest.platformProjectRoot,
      extensionName,
      `${extensionName}.entitlements`,
    )

    const notificationsExtensionEntitlements = getExtensionEntitlements(
      config,
      extensionName,
    )

    fs.mkdirSync(path.dirname(extensionEntitlementsPath), {
      recursive: true,
    })
    fs.writeFileSync(
      extensionEntitlementsPath,
      plist.default.build(notificationsExtensionEntitlements),
    )

    return config
  })
}

module.exports = {withExtensionEntitlements}
