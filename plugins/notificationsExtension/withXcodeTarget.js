const {withXcodeProject} = require('expo/config-plugins')

const withXcodeTarget = (
  config,
  {extensionName, controllerName, soundFiles},
) => {
  return withXcodeProject(config, config => {
    let pbxProject = config.modResults

    // xcode.addTarget only links dependencies when both sections exist.
    const objects = pbxProject.hash.project.objects
    objects.PBXTargetDependency ??= {}
    objects.PBXContainerItemProxy ??= {}

    const target = pbxProject.addTarget(
      extensionName,
      'app_extension',
      extensionName,
    )
    pbxProject.addBuildPhase([], 'PBXSourcesBuildPhase', 'Sources', target.uuid)
    pbxProject.addBuildPhase(
      [],
      'PBXResourcesBuildPhase',
      'Resources',
      target.uuid,
    )
    // File references already include the extension folder relative to ios.
    const pbxGroupKey = pbxProject.pbxCreateGroup(extensionName)
    pbxProject.addToPbxGroup(
      pbxGroupKey,
      pbxProject.getFirstProject().firstProject.mainGroup,
    )
    pbxProject.addFile(`${extensionName}/Info.plist`, pbxGroupKey)
    pbxProject.addSourceFile(
      `${extensionName}/${controllerName}.swift`,
      {target: target.uuid},
      pbxGroupKey,
    )

    for (const file of soundFiles) {
      pbxProject.addResourceFile(
        `${extensionName}/${file}`,
        {target: target.uuid},
        pbxGroupKey,
      )
    }

    var configurations = pbxProject.pbxXCBuildConfigurationSection()
    for (var key in configurations) {
      if (typeof configurations[key].buildSettings !== 'undefined') {
        var buildSettingsObj = configurations[key].buildSettings
        if (
          typeof buildSettingsObj.PRODUCT_NAME !== 'undefined' &&
          buildSettingsObj.PRODUCT_NAME === `"${extensionName}"`
        ) {
          buildSettingsObj.CLANG_ENABLE_MODULES = 'YES'
          buildSettingsObj.INFOPLIST_FILE = `"${extensionName}/Info.plist"`
          buildSettingsObj.CODE_SIGN_ENTITLEMENTS = `"${extensionName}/${extensionName}.entitlements"`
          buildSettingsObj.CODE_SIGN_STYLE = 'Automatic'
          buildSettingsObj.CURRENT_PROJECT_VERSION = `"${config.ios?.buildNumber ?? process.env.BSKY_IOS_BUILD_NUMBER ?? '1'}"`
          buildSettingsObj.GENERATE_INFOPLIST_FILE = 'YES'
          buildSettingsObj.MARKETING_VERSION = `"${config.version}"`
          buildSettingsObj.PRODUCT_BUNDLE_IDENTIFIER = `"${config.ios?.bundleIdentifier}.${extensionName}"`
          buildSettingsObj.SWIFT_EMIT_LOC_STRINGS = 'YES'
          buildSettingsObj.SWIFT_VERSION = '5.0'
          buildSettingsObj.TARGETED_DEVICE_FAMILY = `"1,2"`
          if (config.ios?.appleTeamId) {
            buildSettingsObj.DEVELOPMENT_TEAM = config.ios.appleTeamId
          }
        }
      }
    }

    if (config.ios?.appleTeamId) {
      pbxProject.addTargetAttribute(
        'DevelopmentTeam',
        config.ios.appleTeamId,
        target,
      )
    }

    return config
  })
}

module.exports = {withXcodeTarget}
