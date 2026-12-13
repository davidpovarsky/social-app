/* eslint-disable import/no-nodejs-modules -- Config plugin tests run in Node. */
const path = require('node:path')
const XcodeProject = require('xcode/lib/pbxProject')
const parser = require('xcode/lib/parser/pbxproj')

const notifications = require('./notificationsExtension/withXcodeTarget')
const share = require('./shareExtension/withXcodeTarget')
const clip = require('./starterPackAppClipExtension/withXcodeTarget')

jest.mock('expo/config-plugins', () => ({
  ...jest.requireActual('expo/config-plugins'),
  withXcodeProject: (config, action) => action(config),
}))

const MAIN = 'AAAAAAAAAAAAAAAAAAAAAAAA'
const PROJECT = 'BBBBBBBBBBBBBBBBBBBBBBBB'
const GROUP = 'CCCCCCCCCCCCCCCCCCCCCCCC'

const unquote = value => value.replace(/^"|"$/g, '')
const entries = section =>
  Object.entries(section).filter(([key]) => !key.endsWith('_comment'))

/** Use the installed parser, writer and graph methods with stable fixture IDs. */
function createProject({withWidget = true} = {}) {
  const project = new XcodeProject('project.pbxproj')
  // RN Jest stubs crypto; UUID randomness is unrelated to project structure.
  let nextId = 0
  project.generateUuid = () =>
    `F${(++nextId).toString(16).padStart(23, '0').toUpperCase()}`
  const objects = {
    PBXProject: {
      [PROJECT]: {
        isa: 'PBXProject',
        mainGroup: GROUP,
        targets: [{value: MAIN, comment: 'TorahSocial'}],
        attributes: {
          TargetAttributes: {[MAIN]: {DevelopmentTeam: 'MAIN_TEAM'}},
        },
      },
    },
    PBXGroup: {
      [GROUP]: {isa: 'PBXGroup', children: [], sourceTree: '"<group>"'},
    },
    PBXNativeTarget: {
      [MAIN]: {
        isa: 'PBXNativeTarget',
        name: 'TorahSocial',
        productName: 'TorahSocial',
        productType: '"com.apple.product-type.application"',
        buildPhases: [],
        buildRules: [],
        dependencies: [],
      },
    },
    PBXBuildFile: {},
    PBXFileReference: {},
    PBXContainerItemProxy: {},
    PBXTargetDependency: {},
    XCBuildConfiguration: {},
    XCConfigurationList: {},
  }
  project.hash = {
    project: {
      archiveVersion: 1,
      objectVersion: 54,
      objects,
      rootObject: PROJECT,
    },
  }
  for (const name of ['Products', 'Resources']) {
    project.addToPbxGroup(project.pbxCreateGroup(name), GROUP)
  }
  objects.PBXNativeTarget[MAIN].productReference = project.addProductFile(
    'TorahSocial',
    {target: MAIN, explicitFileType: 'wrapper.application'},
  ).fileRef
  const configs = project.addXCConfigurationList(
    ['Debug', 'Release'].map(name => ({
      isa: 'XCBuildConfiguration',
      name,
      buildSettings: {
        PRODUCT_NAME: '"TorahSocial"',
        DEVELOPMENT_TEAM: 'MAIN_TEAM',
        CUSTOM_SETTING: 'preserve-main',
      },
    })),
    'Release',
    'Main configurations',
  )
  objects.PBXNativeTarget[MAIN].buildConfigurationList = configs.uuid
  objects.PBXProject[PROJECT].buildConfigurationList = configs.uuid
  project.addBuildPhase([], 'PBXSourcesBuildPhase', 'Sources', MAIN)
  project.addBuildPhase([], 'PBXResourcesBuildPhase', 'Resources', MAIN)
  const mainGroup = project.pbxCreateGroup('TorahSocial')
  project.addToPbxGroup(mainGroup, GROUP)
  project.addSourceFile(
    'TorahSocial/AppDelegate.swift',
    {target: MAIN},
    mainGroup,
  )
  project.addResourceFile(
    'TorahSocial/Images.xcassets',
    {target: MAIN},
    mainGroup,
  )

  if (withWidget) addWidget(project)
  return project
}

function addWidget(project) {
  const widgets = project.addTarget('ExpoWidgetsTarget', 'app_extension')
  project.addBuildPhase([], 'PBXSourcesBuildPhase', 'Sources', widgets.uuid)
  const widgetGroup = project.pbxCreateGroup('ExpoWidgetsTarget')
  project.addToPbxGroup(widgetGroup, GROUP)
  project.addSourceFile(
    'ExpoWidgetsTarget/index.swift',
    {target: widgets.uuid},
    widgetGroup,
  )
  project.addTargetAttribute('DevelopmentTeam', 'WIDGET_TEAM', widgets)
}

function target(project, name) {
  return entries(project.hash.project.objects.PBXNativeTarget).find(
    ([, value]) => unquote(value.name) === name,
  )
}

function operations(project, name, kind) {
  const objects = project.hash.project.objects
  return target(project, name)[1].buildPhases.flatMap(({value}) => {
    const phase = objects[kind]?.[value]
    return (phase?.files ?? []).map(({value: buildFile}) => {
      const reference = objects.PBXBuildFile[buildFile].fileRef
      return {
        reference,
        path: unquote(objects.PBXFileReference[reference].path),
      }
    })
  })
}

/** Resolve only a real, unambiguous parent chain rooted at PBXProject.mainGroup. */
function resolveFile(project, reference, seen = []) {
  const objects = project.hash.project.objects
  if (seen.includes(reference)) throw new Error('Cyclic group')
  const item =
    objects.PBXFileReference[reference] ?? objects.PBXGroup[reference]
  const relative = unquote(item.path ?? '')
  if (reference === objects.PBXProject[PROJECT].mainGroup) return relative
  const parents = entries(objects.PBXGroup).filter(([, group]) =>
    group.children.some(child => child.value === reference),
  )
  if (parents.length !== 1) throw new Error('Orphan or ambiguous active file')
  return path.posix.join(
    resolveFile(project, parents[0][0], [...seen, reference]),
    relative,
  )
}

function existingState(project) {
  const objects = project.hash.project.objects
  const widgetId = target(project, 'ExpoWidgetsTarget')[0]
  return JSON.stringify({
    configurations: entries(objects.XCBuildConfiguration),
    mainSources: operations(project, 'TorahSocial', 'PBXSourcesBuildPhase'),
    mainResources: operations(project, 'TorahSocial', 'PBXResourcesBuildPhase'),
    widget: objects.PBXNativeTarget[widgetId],
    widgetSources: operations(
      project,
      'ExpoWidgetsTarget',
      'PBXSourcesBuildPhase',
    ),
    attributes: objects.PBXProject[PROJECT].attributes,
  })
}

function configFor(project) {
  return {
    name: 'Torah Social',
    slug: 'torah-social',
    version: '1.2.3',
    ios: {
      bundleIdentifier: 'com.davidpovarsky.torahsocial',
      appleTeamId: 'TESTTEAM42',
      buildNumber: '23',
    },
    modResults: project,
  }
}

function generateExtensions() {
  const project = createProject()
  const original = existingState(project)
  const originalConfigurationIds = new Set(
    entries(project.hash.project.objects.XCBuildConfiguration).map(
      ([id]) => id,
    ),
  )
  const config = configFor(project)
  notifications.withXcodeTarget(config, {
    extensionName: 'BlueskyNSE',
    controllerName: 'NotificationService',
    soundFiles: ['dm.aiff'],
  })
  share.withXcodeTarget(config, {
    extensionName: 'Share-with-Bluesky',
    controllerName: 'ShareViewController',
  })
  project.hash = parser.parse(project.writeSync())
  return {project, original, originalConfigurationIds}
}

function expectDependencies(project, names) {
  const objects = project.hash.project.objects
  const dependencies = target(project, 'TorahSocial')[1].dependencies
  const expected = names.map(name => target(project, name)[0]).sort()
  expect(
    dependencies
      .map(({value}) => objects.PBXTargetDependency[value].target)
      .sort(),
  ).toEqual(expected)
  expect(entries(objects.PBXTargetDependency)).toHaveLength(names.length)
  expect(entries(objects.PBXContainerItemProxy)).toHaveLength(names.length)
  for (const {value} of dependencies) {
    const dependency = objects.PBXTargetDependency[value]
    const proxy = objects.PBXContainerItemProxy[dependency.targetProxy]
    expect(proxy.containerPortal).toBe(PROJECT)
    expect(String(proxy.proxyType)).toBe('1')
    expect(proxy.remoteGlobalIDString).toBe(dependency.target)
  }
}

describe.each([
  ['BlueskyNSE', notifications.withXcodeTarget, 'NotificationService'],
  ['Share-with-Bluesky', share.withXcodeTarget, 'ShareViewController'],
])('%s dependency creation', (name, withTarget, controllerName) => {
  it.each([
    [
      'both dependency sections',
      ['PBXTargetDependency', 'PBXContainerItemProxy'],
    ],
    ['target dependency section', ['PBXTargetDependency']],
    ['container proxy section', ['PBXContainerItemProxy']],
  ])('creates one linked dependency when %s are absent', (_label, absent) => {
    const project = createProject({withWidget: false})
    for (const section of absent) delete project.hash.project.objects[section]
    withTarget(configFor(project), {
      extensionName: name,
      controllerName,
      soundFiles: ['dm.aiff'],
    })
    project.hash = parser.parse(project.writeSync())
    expectDependencies(project, [name])
  })
})

it('keeps both fresh-template extension dependencies when widgets are added last', () => {
  const project = createProject({withWidget: false})
  delete project.hash.project.objects.PBXTargetDependency
  delete project.hash.project.objects.PBXContainerItemProxy
  const config = configFor(project)
  notifications.withXcodeTarget(config, {
    extensionName: 'BlueskyNSE',
    controllerName: 'NotificationService',
    soundFiles: ['dm.aiff'],
  })
  share.withXcodeTarget(config, {
    extensionName: 'Share-with-Bluesky',
    controllerName: 'ShareViewController',
  })
  expectDependencies(project, ['BlueskyNSE', 'Share-with-Bluesky'])
  addWidget(project)
  project.hash = parser.parse(project.writeSync())
  expectDependencies(project, [
    'BlueskyNSE',
    'Share-with-Bluesky',
    'ExpoWidgetsTarget',
  ])
})

it.each(['first', 'last'])(
  'links App Clip exactly once when created %s',
  position => {
    const project = createProject({withWidget: false})
    delete project.hash.project.objects.PBXTargetDependency
    delete project.hash.project.objects.PBXContainerItemProxy
    const config = configFor(project)
    const addClip = () =>
      clip.withXcodeTarget(config, {targetName: 'BlueskyClip'})
    if (position === 'first') addClip()
    notifications.withXcodeTarget(config, {
      extensionName: 'BlueskyNSE',
      controllerName: 'NotificationService',
      soundFiles: ['dm.aiff'],
    })
    share.withXcodeTarget(config, {
      extensionName: 'Share-with-Bluesky',
      controllerName: 'ShareViewController',
    })
    if (position === 'last') addClip()
    addWidget(project)
    project.hash = parser.parse(project.writeSync())
    expectDependencies(project, [
      'BlueskyNSE',
      'Share-with-Bluesky',
      'BlueskyClip',
      'ExpoWidgetsTarget',
    ])
  },
)

it('connects both extension groups and resolves every child exactly once', () => {
  const {project} = generateExtensions()
  const objects = project.hash.project.objects
  for (const name of ['BlueskyNSE', 'Share-with-Bluesky']) {
    const groups = entries(objects.PBXGroup).filter(
      ([, group]) => unquote(group.name ?? '') === name,
    )
    expect(groups).toHaveLength(1)
    const [groupId, group] = groups[0]
    expect(
      objects.PBXGroup[GROUP].children.filter(child => child.value === groupId),
    ).toHaveLength(1)
    expect(new Set(group.children.map(child => child.value)).size).toBe(
      group.children.length,
    )
    for (const child of group.children) {
      const file = unquote(objects.PBXFileReference[child.value].path)
      expect(resolveFile(project, child.value)).toBe(
        `${name}/${path.posix.basename(file)}`,
      )
    }
  }
})

it('bundles the notification sound once as a resource and never compiles it', () => {
  const {project} = generateExtensions()
  expect(operations(project, 'BlueskyNSE', 'PBXResourcesBuildPhase')).toEqual([
    expect.objectContaining({path: 'BlueskyNSE/dm.aiff'}),
  ])
  expect(
    operations(project, 'BlueskyNSE', 'PBXSourcesBuildPhase').map(
      file => file.path,
    ),
  ).toEqual(['BlueskyNSE/NotificationService.swift'])
})

it('keeps distinct plist references and each controller in its own target', () => {
  const {project} = generateExtensions()
  const references = entries(project.hash.project.objects.PBXFileReference)
  for (const [name, controller] of [
    ['BlueskyNSE', 'NotificationService'],
    ['Share-with-Bluesky', 'ShareViewController'],
  ]) {
    expect(
      references.filter(
        ([, file]) => unquote(file.path) === `${name}/Info.plist`,
      ),
    ).toHaveLength(1)
    expect(
      operations(project, name, 'PBXSourcesBuildPhase').filter(file =>
        file.path.endsWith('.swift'),
      ),
    ).toEqual([expect.objectContaining({path: `${name}/${controller}.swift`})])
  }
  expect(
    entries(project.hash.project.objects.PBXNativeTarget)
      .map(([, value]) => unquote(value.name))
      .sort(),
  ).toEqual([
    'BlueskyNSE',
    'ExpoWidgetsTarget',
    'Share-with-Bluesky',
    'TorahSocial',
  ])
})

it('preserves main and widget configuration, sources and resource operations', () => {
  const {project, original, originalConfigurationIds} = generateExtensions()
  const objects = project.hash.project.objects
  const attributes = objects.PBXProject[PROJECT].attributes
  const expectedNewTargets = ['BlueskyNSE', 'Share-with-Bluesky']
  const originalAttributes = {...attributes.TargetAttributes}
  for (const name of expectedNewTargets)
    delete originalAttributes[target(project, name)[0]]
  const fullConfigurations = objects.XCBuildConfiguration
  objects.XCBuildConfiguration = Object.fromEntries(
    entries(fullConfigurations).filter(([id]) =>
      originalConfigurationIds.has(id),
    ),
  )
  attributes.TargetAttributes = originalAttributes
  expect(existingState(project)).toBe(original)
  objects.XCBuildConfiguration = fullConfigurations

  const main = target(project, 'TorahSocial')[1]
  const expected = ['BlueskyNSE', 'ExpoWidgetsTarget', 'Share-with-Bluesky']
    .map(name => target(project, name)[0])
    .sort()
  expect(
    main.dependencies
      .map(({value}) => objects.PBXTargetDependency[value].target)
      .sort(),
  ).toEqual(expected)
  const embedded = main.buildPhases.flatMap(({value}) => {
    const phase = objects.PBXCopyFilesBuildPhase[value]
    if (!phase?.files.length) return []
    expect(String(phase.dstSubfolderSpec)).toBe('13')
    expect(unquote(phase.dstPath)).toBe('')
    return phase.files.map(
      ({value: fileId}) => objects.PBXBuildFile[fileId].fileRef,
    )
  })
  expect(embedded.sort()).toEqual(
    expected.map(id => objects.PBXNativeTarget[id].productReference).sort(),
  )
})
