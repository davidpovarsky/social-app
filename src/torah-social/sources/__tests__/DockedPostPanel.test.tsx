import {type ReactNode} from 'react'
import {act, fireEvent, render} from '@testing-library/react-native'

import {type app} from '#/lexicons'
import {DockedPostPanel as NativeDockedPostPanel} from '../DockedPostPanel'
import {DockedPostPanel as WebDockedPostPanel} from '../DockedPostPanel.web'

const mockOpenComposer = jest.fn()

jest.mock('#/lib/hooks/useOpenComposer', () => ({
  useOpenComposer: () => ({openComposer: mockOpenComposer}),
}))
jest.mock('#/lib/strings/text-direction', () => ({
  getPhysicalTextAlignStyle: () => ({}),
}))
jest.mock('#/locale/layoutDirection', () => ({useIsRTL: () => true}))
jest.mock('#/state/cache/post-shadow', () => ({
  POST_TOMBSTONE: Symbol('deleted'),
  usePostShadow: (post: unknown) => post,
}))
jest.mock('#/view/com/util/UserAvatar', () => ({
  PreviewableUserAvatar: () => null,
}))
jest.mock('#/alf', () => ({
  atoms: {},
  web: () => ({}),
  useTheme: () => ({name: 'light', atoms: {}, palette: {}}),
}))
jest.mock('#/components/icons/Chevron', () => ({
  ChevronBottom_Stroke2_Corner0_Rounded: () => null,
  ChevronTop_Stroke2_Corner0_Rounded: () => null,
}))
jest.mock('#/components/RichText', () => ({RichText: () => null}))
jest.mock('#/components/Typography', () => ({
  Text: jest.requireActual<typeof import('react-native')>('react-native').Text,
}))
jest.mock('#/components/PostControls', () => {
  const {createElement} = jest.requireActual<typeof import('react')>('react')
  const {Pressable} =
    jest.requireActual<typeof import('react-native')>('react-native')
  return {
    PostControls: ({onPressReply}: {onPressReply: () => void}) =>
      createElement(Pressable, {
        testID: 'dockedReplyAction',
        onPress: onPressReply,
      }),
  }
})
jest.mock('#/lexicons', () => ({app: {bsky: {feed: {post: {}}}}}))
jest.mock('#/types/bsky', () => ({matches: () => true}))
jest.mock('@bsky/sdk/richtext', () => ({
  RichText: class {
    text: string
    constructor({text}: {text: string}) {
      this.text = text
    }
  },
}))
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({bottom: 0}),
}))
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: {
    View: jest.requireActual<typeof import('react-native')>('react-native')
      .View,
  },
  interpolate: () => 104,
  runOnJS: (callback: () => void) => callback,
  useAnimatedStyle: () => ({}),
  useSharedValue: (value: number) => ({get: () => value, set: () => {}}),
  withSpring: (value: number) => value,
}))
jest.mock('react-native-gesture-handler', () => ({
  GestureDetector: ({children}: {children: ReactNode}) => children,
  Gesture: {
    Pan: () => {
      const gesture = {
        onStart: () => gesture,
        onUpdate: () => gesture,
        onEnd: () => gesture,
      }
      return gesture
    },
  },
}))

const post = {
  uri: 'at://did:plc:reader-test/app.bsky.feed.post/example',
  cid: 'test-cid',
  author: {did: 'did:plc:reader-test', handle: 'reader.test'},
  record: {text: 'תגובה למקור', langs: ['he']},
} as unknown as app.bsky.feed.defs.PostView

describe.each([
  ['native', NativeDockedPostPanel],
  ['web', WebDockedPostPanel],
] as const)('%s docked post reply transition', (_platform, Panel) => {
  beforeEach(() => mockOpenComposer.mockClear())

  it('waits for the reader to close before opening the composer', () => {
    let finishClose: (() => void) | undefined
    const onClose = jest.fn((afterClose: () => void) => {
      finishClose = afterClose
    })
    const screen = render(<Panel post={post} onClose={onClose} />)
    fireEvent.press(screen.getByLabelText('הרחב פוסט מעוגן'))
    fireEvent.press(screen.getByTestId('dockedReplyAction'))

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(mockOpenComposer).not.toHaveBeenCalled()
    expect(finishClose).toBeDefined()

    act(() => finishClose?.())
    expect(mockOpenComposer).toHaveBeenCalledTimes(1)
    expect(mockOpenComposer).toHaveBeenCalledWith({
      replyTo: {
        uri: post.uri,
        cid: post.cid,
        text: 'תגובה למקור',
        author: post.author,
        langs: ['he'],
      },
      logContext: 'PostReply',
    })
  })
})
