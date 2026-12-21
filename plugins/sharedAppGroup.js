const {withEntitlementsPlist, withInfoPlist} = require('expo/config-plugins')

const APP_GROUP_ENTITLEMENT = 'com.apple.security.application-groups'
const APP_GROUP_INFO_KEY = 'SharedAppGroup'

/** Resolve one shared container without falling back to another app's group. */
function getSharedAppGroup(config) {
  const groups = config.ios?.entitlements?.[APP_GROUP_ENTITLEMENT] ?? []
  if (!Array.isArray(groups)) {
    throw new Error('ios.entitlements App Groups must be an array.')
  }
  const explicitGroup = config.ios?.infoPlist?.[APP_GROUP_INFO_KEY]
  const group = explicitGroup ?? (groups.length === 1 ? groups[0] : undefined)

  if (typeof group !== 'string' || !/^group\.[A-Za-z0-9.-]+$/.test(group)) {
    throw new Error(
      'Configure one iOS App Group or select ios.infoPlist.SharedAppGroup explicitly.',
    )
  }
  if (!groups.includes(group)) {
    throw new Error('SharedAppGroup must be declared in ios.entitlements.')
  }
  return group
}

/** Keep existing main-app capabilities while publishing its runtime group. */
function withSharedAppGroup(config) {
  config = withEntitlementsPlist(config, config => {
    config.modResults[APP_GROUP_ENTITLEMENT] = [
      ...new Set([
        ...(config.modResults[APP_GROUP_ENTITLEMENT] ?? []),
        ...(config.ios?.entitlements?.[APP_GROUP_ENTITLEMENT] ?? []),
        getSharedAppGroup(config),
      ]),
    ]
    return config
  })
  return withInfoPlist(config, config => {
    config.modResults[APP_GROUP_INFO_KEY] = getSharedAppGroup(config)
    return config
  })
}

/** Preserve extension-specific requested capabilities and add the shared group. */
function getExtensionEntitlements(config, targetName, defaults = {}) {
  const extensions =
    config.extra?.eas?.build?.experimental?.ios?.appExtensions ?? []
  const requested =
    extensions.find(extension => extension.targetName === targetName)
      ?.entitlements ?? {}
  return {
    ...defaults,
    ...requested,
    [APP_GROUP_ENTITLEMENT]: [
      ...new Set([
        ...(defaults[APP_GROUP_ENTITLEMENT] ?? []),
        ...(requested[APP_GROUP_ENTITLEMENT] ?? []),
        getSharedAppGroup(config),
      ]),
    ],
  }
}

module.exports = {
  APP_GROUP_INFO_KEY,
  getSharedAppGroup,
  getExtensionEntitlements,
  withSharedAppGroup,
}
