import {type ReactNode} from 'react'
import {act, fireEvent, render} from '@testing-library/react-native'

import {type DialogControlProps} from '#/components/Dialog/types'
import {resolveTorahSource} from '../../sefaria/api'
import {type TorahSource} from '../../sefaria/types'
import {SourcePickerDialog} from '../SourcePickerDialog'

let mockDialogOnClose: (() => void) | undefined

jest.mock('#/lib/strings/text-direction', () => ({
  getPhysicalTextAlignStyle: () => ({}),
}))
jest.mock('#/view/com/composer/text-input/textInputWebEmitter', () => ({
  textInputWebEmitter: {emit: jest.fn()},
}))
jest.mock('#/alf', () => ({
  atoms: {},
  web: () => ({}),
  useTheme: () => ({
    name: 'light',
    atoms: {bg: {}, border_contrast_low: {}},
    palette: {},
  }),
}))
jest.mock('#/components/Dialog', () => {
  const {createElement} = jest.requireActual<typeof import('react')>('react')
  const {View, TextInput} =
    jest.requireActual<typeof import('react-native')>('react-native')
  return {
    Outer: ({
      children,
      onClose,
    }: {
      children: ReactNode
      onClose?: () => void
    }) => {
      mockDialogOnClose = onClose
      return createElement(View, null, children)
    },
    Handle: () => null,
    ScrollableInner: View,
    Input: TextInput,
  }
})
jest.mock('#/components/Button', () => {
  const {createElement} = jest.requireActual<typeof import('react')>('react')
  const {Pressable, Text} =
    jest.requireActual<typeof import('react-native')>('react-native')
  return {
    Button: ({
      children,
      label,
      ...props
    }: {
      children?: ReactNode
      label?: string
    }) =>
      createElement(Pressable, {...props, accessibilityLabel: label}, children),
    ButtonText: Text,
    ButtonIcon: () => null,
  }
})
jest.mock('#/components/forms/TextField', () => ({
  Root: jest.requireActual<typeof import('react-native')>('react-native').View,
}))
jest.mock('#/components/Typography', () => ({
  Text: jest.requireActual<typeof import('react-native')>('react-native').Text,
}))
jest.mock('#/components/icons/PageText', () => ({
  PageText_Stroke2_Corner0_Rounded: () => null,
}))
jest.mock('#/components/icons/Plus', () => ({
  PlusLarge_Stroke2_Corner0_Rounded: () => null,
}))
jest.mock('../../sefaria/api', () => ({
  resolveTorahSource: jest.fn(),
  searchTorahSources: jest.fn().mockResolvedValue([]),
}))

const resolveSource = jest.mocked(resolveTorahSource)
const source = (ref: string): TorahSource => ({
  ref,
  heRef: ref,
  uri: `https://www.sefaria.org/${ref.replaceAll(' ', '_')}`,
  preview: `Source text for ${ref}`,
})

function pendingSource() {
  let resolve!: (source: TorahSource) => void
  let reject!: (error: Error) => void
  const promise = new Promise<TorahSource>((res, rej) => {
    resolve = res
    reject = rej
  })
  return {promise, resolve, reject}
}

function picker() {
  const control: DialogControlProps = {
    id: 'source-picker-test',
    ref: {current: null},
    open: jest.fn(),
    close: jest.fn(callback => {
      mockDialogOnClose?.()
      callback?.()
    }),
  }
  const screen = render(
    <SourcePickerDialog control={control} onSelect={jest.fn()} />,
  )
  const enter = (query: string) =>
    fireEvent.changeText(screen.getByTestId('torahSourceQueryInput'), query)
  const submit = () => fireEvent.press(screen.getByLabelText('בדוק מקור'))
  return {screen, enter, submit}
}

beforeEach(() => {
  jest.useFakeTimers()
  resolveSource.mockReset()
  mockDialogOnClose = undefined
})

afterEach(() => {
  jest.clearAllTimers()
  jest.useRealTimers()
})

it('discards a delayed result after the picker is dismissed', async () => {
  const pending = pendingSource()
  resolveSource.mockReturnValueOnce(pending.promise)
  const {screen, enter, submit} = picker()
  enter('Genesis 1:1')
  submit()
  fireEvent.press(screen.getByLabelText('סגור'))

  await act(async () => {
    pending.resolve(source('Genesis 1:1'))
    await pending.promise
  })

  expect(screen.queryByText('Source text for Genesis 1:1')).toBeNull()
  expect(screen.getByTestId('torahSourceQueryInput').props.value).toBe('')
  expect(resolveSource.mock.calls[0][1]?.aborted).toBe(true)
})

it('allows a new query while ignoring completion of the superseded query', async () => {
  const first = pendingSource()
  const second = pendingSource()
  resolveSource
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(second.promise)
  const {screen, enter, submit} = picker()
  enter('Genesis 1:1')
  submit()
  enter('Exodus 1:1')
  submit()
  expect(resolveSource).toHaveBeenCalledTimes(2)

  await act(async () => {
    second.resolve(source('Exodus 1:1'))
    await second.promise
  })
  await act(async () => {
    first.resolve(source('Genesis 1:1'))
    await first.promise
  })

  expect(screen.getByText('Source text for Exodus 1:1')).toBeTruthy()
  expect(screen.queryByText('Source text for Genesis 1:1')).toBeNull()
  expect(resolveSource.mock.calls[0][1]?.aborted).toBe(true)
})

it('does not replace the new query with an obsolete request error', async () => {
  const first = pendingSource()
  const second = pendingSource()
  resolveSource
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(second.promise)
  const {screen, enter, submit} = picker()
  enter('Genesis 1:1')
  submit()
  enter('Exodus 1:1')
  submit()
  await act(async () => {
    first.reject(new Error('obsolete response'))
    await first.promise.catch(() => {})
  })
  expect(screen.queryByText('obsolete response')).toBeNull()
  await act(async () => {
    second.resolve(source('Exodus 1:1'))
    await second.promise
  })
  expect(screen.getByText('Source text for Exodus 1:1')).toBeTruthy()
})

it('aborts a pending resolution when the composer unmounts', () => {
  resolveSource.mockReturnValueOnce(pendingSource().promise)
  const {screen, enter, submit} = picker()
  enter('Genesis 1:1')
  submit()
  const signal = resolveSource.mock.calls[0][1]
  screen.unmount()
  expect(signal?.aborted).toBe(true)
})

it('coalesces repeated submit events before the loading state is rendered', async () => {
  const pending = pendingSource()
  resolveSource.mockReturnValue(pending.promise)
  const {screen, enter} = picker()
  enter('Genesis 1:1')
  const submit = screen.getByTestId('torahSourceQueryInput').props
    .onSubmitEditing as () => void
  act(() => {
    submit()
    submit()
  })
  expect(resolveSource).toHaveBeenCalledTimes(1)
  await act(async () => {
    pending.resolve(source('Genesis 1:1'))
    await pending.promise
  })
  expect(screen.getByText('Source text for Genesis 1:1')).toBeTruthy()
})
