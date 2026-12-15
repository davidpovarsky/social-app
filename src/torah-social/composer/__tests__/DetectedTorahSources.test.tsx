import type * as ReactNative from 'react-native'
import {act, fireEvent, render} from '@testing-library/react-native'

import {textInputWebEmitter} from '#/view/com/composer/text-input/textInputWebEmitter'
import {detectTorahSources} from '../../sefaria/linker'
import {type DetectedTorahSource} from '../../sefaria/types'
import {formatTorahQuoteForInsertion} from '../../sources/quoteBlock'
import {DetectedTorahSources} from '../DetectedTorahSources'

jest.mock('#/lib/strings/text-direction', () => ({
  getPhysicalTextAlignStyle: () => ({}),
}))
jest.mock('#/locale/layoutDirection', () => ({useIsRTL: () => true}))
jest.mock('#/alf', () => ({
  atoms: {},
  useTheme: () => ({
    name: 'light',
    atoms: {
      bg: {backgroundColor: '#fff'},
      border_contrast_low: {borderColor: '#ccc'},
      text_contrast_high: {},
      text_contrast_medium: {},
    },
    palette: {primary_500: '#654'},
  }),
}))
jest.mock('#/components/Typography', () => ({
  Text: jest.requireActual<typeof ReactNative>('react-native').Text,
}))
jest.mock('#/view/com/composer/text-input/textInputWebEmitter', () => ({
  textInputWebEmitter: {emit: jest.fn()},
}))
jest.mock('../../sefaria/linker', () => ({detectTorahSources: jest.fn()}))

const detectSources = jest.mocked(detectTorahSources)
const emit = jest.mocked(textInputWebEmitter.emit)
const source = (ref: string): DetectedTorahSource => ({
  ref,
  heRef: ref,
  uri: `https://www.sefaria.org/${ref}`,
  preview: `Source text for ${ref}`,
  matchedText: ref,
  startChar: 0,
  endChar: ref.length,
  ambiguous: false,
})

function pendingSources() {
  let resolve!: (value: DetectedTorahSource[]) => void
  const promise = new Promise<DetectedTorahSource[]>(res => {
    resolve = res
  })
  return {promise, resolve}
}

function beginDetection() {
  act(() => {
    jest.advanceTimersByTime(700)
  })
}

async function finishDetection(
  pending: ReturnType<typeof pendingSources>,
  items: DetectedTorahSource[],
) {
  await act(async () => {
    pending.resolve(items)
    await pending.promise
  })
}

beforeEach(() => {
  jest.useFakeTimers()
  detectSources.mockReset()
  emit.mockClear()
})

afterEach(() => {
  jest.clearAllTimers()
  jest.useRealTimers()
})

it('hides previous draft suggestions until the current draft is resolved', async () => {
  const first = pendingSources()
  const second = pendingSources()
  detectSources
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(second.promise)
  const onSelect = jest.fn()
  const screen = render(
    <DetectedTorahSources text="Genesis draft" onSelectUri={onSelect} />,
  )
  beginDetection()
  await finishDetection(first, [source('Genesis.1.1')])
  expect(screen.getByTestId('torahAttachSourceBtn')).toBeTruthy()

  screen.rerender(
    <DetectedTorahSources text="Exodus draft" onSelectUri={onSelect} />,
  )
  expect(screen.queryByTestId('torahAttachSourceBtn')).toBeNull()
  expect(screen.queryByTestId('torahInsertTextBtn')).toBeNull()
  beginDetection()
  expect(screen.queryByTestId('torahAttachSourceBtn')).toBeNull()
  await finishDetection(second, [source('Exodus.1.1')])
  fireEvent.press(screen.getByTestId('torahAttachSourceBtn'))

  expect(onSelect).toHaveBeenCalledWith(source('Exodus.1.1').uri)
  expect(onSelect).toHaveBeenCalledTimes(1)
})

it('ignores completion of an aborted detection after the new draft resolves', async () => {
  const first = pendingSources()
  const second = pendingSources()
  detectSources
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(second.promise)
  const onSelect = jest.fn()
  const screen = render(
    <DetectedTorahSources text="Genesis draft" onSelectUri={onSelect} />,
  )
  beginDetection()
  screen.rerender(
    <DetectedTorahSources text="Exodus draft" onSelectUri={onSelect} />,
  )
  beginDetection()
  await finishDetection(second, [source('Exodus.1.1')])
  await finishDetection(first, [source('Genesis.1.1')])
  fireEvent.press(screen.getByTestId('torahAttachSourceBtn'))

  expect(detectSources.mock.calls[0][1]?.aborted).toBe(true)
  expect(onSelect).toHaveBeenCalledWith(source('Exodus.1.1').uri)
})

it('clears suggestions while disabled and resolves again when reenabled', async () => {
  const first = pendingSources()
  const second = pendingSources()
  detectSources
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(second.promise)
  const onSelect = jest.fn()
  const screen = render(
    <DetectedTorahSources text="Genesis draft" onSelectUri={onSelect} />,
  )
  beginDetection()
  await finishDetection(first, [source('Genesis.1.1')])
  screen.rerender(
    <DetectedTorahSources
      text="Genesis draft"
      disabled
      onSelectUri={onSelect}
    />,
  )
  expect(screen.queryByTestId('torahAttachSourceBtn')).toBeNull()

  screen.rerender(
    <DetectedTorahSources text="Genesis draft" onSelectUri={onSelect} />,
  )
  expect(screen.queryByTestId('torahAttachSourceBtn')).toBeNull()
  beginDetection()
  await finishDetection(second, [source('Genesis.1.1')])
  expect(screen.getByTestId('torahAttachSourceBtn')).toBeTruthy()
  expect(detectSources).toHaveBeenCalledTimes(2)
})

it('keeps duplicate-insertion protection before and after the text update', async () => {
  const first = pendingSources()
  const second = pendingSources()
  detectSources
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(second.promise)
  const item = source('Genesis.1.1')
  const text = 'Genesis draft'
  const onSelect = jest.fn()
  const screen = render(
    <DetectedTorahSources text={text} onSelectUri={onSelect} />,
  )
  beginDetection()
  await finishDetection(first, [item])
  fireEvent.press(screen.getByTestId('torahInsertTextBtn'))
  fireEvent.press(screen.getByTestId('torahInsertTextBtn'))
  expect(emit).toHaveBeenCalledTimes(1)

  screen.rerender(
    <DetectedTorahSources
      text={text + formatTorahQuoteForInsertion(item)}
      onSelectUri={onSelect}
    />,
  )
  beginDetection()
  await finishDetection(second, [item])
  fireEvent.press(screen.getByTestId('torahInsertTextBtn'))
  expect(emit).toHaveBeenCalledTimes(1)
})
