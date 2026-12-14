import {type createElement} from 'react'
import type * as ReactNative from 'react-native'
import {act, fireEvent, render} from '@testing-library/react-native'

import {resolveTorahSource} from '../../sefaria/api'
import {type TorahSource} from '../../sefaria/types'
import {TorahSourceCard} from '../SourceCard'

jest.mock('#/lib/strings/text-direction', () => ({
  getPhysicalTextAlignStyle: () => ({}),
}))
jest.mock('#/locale/layoutDirection', () => ({useIsRTL: () => true}))
jest.mock('#/alf', () => ({
  atoms: {},
  useTheme: () => ({
    name: 'light',
    atoms: {
      border_contrast_low: {borderColor: '#ccc'},
      text_contrast_high: {},
      text_contrast_medium: {},
    },
    palette: {primary_500: '#654', contrast_50: '#fff'},
  }),
}))
jest.mock('#/components/Dialog', () => ({
  useDialogControl: () => ({open: jest.fn()}),
}))
jest.mock('#/components/icons/Chevron', () => ({
  ChevronLeft_Stroke2_Corner0_Rounded: () => null,
  ChevronRight_Stroke2_Corner0_Rounded: () => null,
}))
jest.mock('#/components/Typography', () => ({
  Text: jest.requireActual<typeof ReactNative>('react-native').Text,
}))
jest.mock('expo-image', () => {
  const ReactModule = jest.requireActual<{createElement: typeof createElement}>(
    'react',
  )
  const {View} = jest.requireActual<typeof ReactNative>('react-native')
  return {
    Image: (props: ReactNative.ViewProps) =>
      ReactModule.createElement(View, {...props, testID: 'source-image'}),
  }
})
jest.mock('../SourceReaderDialog', () => ({SourceReaderDialog: () => null}))
jest.mock('../../sefaria/api', () => ({resolveTorahSource: jest.fn()}))

const resolveSource = jest.mocked(resolveTorahSource)
const source = (ref: string): TorahSource => ({
  ref,
  heRef: ref,
  uri: `https://www.sefaria.org/${ref}`,
  preview: `Source text for ${ref}`,
  imageUrl: 'https://images.example.test/manuscript.jpg',
})

function pendingSource() {
  let resolve!: (value: TorahSource) => void
  let reject!: (error: Error) => void
  const promise = new Promise<TorahSource>((res, rej) => {
    resolve = res
    reject = rej
  })
  return {promise, resolve, reject}
}

beforeEach(() => resolveSource.mockReset())

it('replaces old content with the new fallback while the next source loads', async () => {
  const first = pendingSource()
  const second = pendingSource()
  resolveSource
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(second.promise)
  const screen = render(<TorahSourceCard uri={source('Genesis.1.1').uri} />)
  await act(async () => {
    first.resolve(source('Genesis.1.1'))
    await first.promise
  })

  screen.rerender(
    <TorahSourceCard
      uri={source('Exodus.1.1').uri}
      fallbackTitle="New source"
      fallbackDescription="New fallback"
    />,
  )

  expect(screen.queryByText('Source text for Genesis.1.1')).toBeNull()
  expect(screen.getByText('New source')).toBeTruthy()
  expect(screen.getByText('New fallback')).toBeTruthy()
  expect(screen.queryByTestId('source-image')).toBeNull()
  await act(async () => {
    second.resolve(source('Exodus.1.1'))
    await second.promise
  })
  expect(screen.getByText('Source text for Exodus.1.1')).toBeTruthy()
})

it('ignores a superseded response even if it resolves after being aborted', async () => {
  const first = pendingSource()
  const second = pendingSource()
  resolveSource
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(second.promise)
  const screen = render(<TorahSourceCard uri={source('Genesis.1.1').uri} />)
  screen.rerender(<TorahSourceCard uri={source('Exodus.1.1').uri} />)

  await act(async () => {
    second.resolve(source('Exodus.1.1'))
    await second.promise
  })
  await act(async () => {
    first.resolve(source('Genesis.1.1'))
    await first.promise
  })

  expect(resolveSource.mock.calls[0][1]?.aborted).toBe(true)
  expect(screen.getByText('Source text for Exodus.1.1')).toBeTruthy()
  expect(screen.queryByText('Source text for Genesis.1.1')).toBeNull()
})

it('retries an image for a new source after an earlier source image fails', async () => {
  const first = pendingSource()
  const second = pendingSource()
  resolveSource
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(second.promise)
  const screen = render(<TorahSourceCard uri={source('Genesis.1.1').uri} />)
  await act(async () => {
    first.resolve(source('Genesis.1.1'))
    await first.promise
  })
  fireEvent(screen.getByTestId('source-image'), 'error')
  expect(screen.queryByTestId('source-image')).toBeNull()

  screen.rerender(<TorahSourceCard uri={source('Exodus.1.1').uri} />)
  await act(async () => {
    second.resolve(source('Exodus.1.1'))
    await second.promise
  })

  expect(screen.getByTestId('source-image')).toBeTruthy()
})

it('keeps the current fallback when the replacement source fails to resolve', async () => {
  const first = pendingSource()
  const second = pendingSource()
  resolveSource
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(second.promise)
  const screen = render(<TorahSourceCard uri={source('Genesis.1.1').uri} />)
  await act(async () => {
    first.resolve(source('Genesis.1.1'))
    await first.promise
  })
  screen.rerender(
    <TorahSourceCard
      uri={source('Exodus.1.1').uri}
      fallbackDescription="Current fallback"
    />,
  )
  await act(async () => {
    second.reject(new Error('Unavailable'))
    await second.promise.catch(() => {})
  })

  expect(screen.queryByText('Source text for Genesis.1.1')).toBeNull()
  expect(screen.getByText('Current fallback')).toBeTruthy()
})

it('changes image visibility without reloading the same source', async () => {
  const pending = pendingSource()
  resolveSource.mockReturnValueOnce(pending.promise)
  const uri = source('Genesis.1.1').uri
  const screen = render(<TorahSourceCard uri={uri} />)
  await act(async () => {
    pending.resolve(source('Genesis.1.1'))
    await pending.promise
  })
  expect(screen.getByTestId('source-image')).toBeTruthy()

  screen.rerender(<TorahSourceCard uri={`${uri}#no-image`} />)
  expect(screen.queryByTestId('source-image')).toBeNull()
  screen.rerender(<TorahSourceCard uri={uri} />)

  expect(screen.getByTestId('source-image')).toBeTruthy()
  expect(resolveSource).toHaveBeenCalledTimes(1)
})
