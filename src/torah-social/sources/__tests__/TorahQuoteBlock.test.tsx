import type * as ReactNative from 'react-native'
import {fireEvent, render} from '@testing-library/react-native'

import {SourceReaderDialog} from '../SourceReaderDialog'
import {TorahQuoteBlock} from '../TorahQuoteBlock'

const mockOpen = jest.fn()

jest.mock('#/lib/strings/text-direction', () => ({
  getPhysicalTextAlignStyle: () => ({}),
}))
jest.mock('#/alf', () => ({
  atoms: {},
  web: () => ({}),
  useTheme: () => ({
    name: 'light',
    atoms: {
      border_contrast_low: {borderColor: '#ccc'},
      text_contrast_high: {},
      text_contrast_medium: {},
      text_contrast_low: {},
    },
  }),
}))
jest.mock('#/components/Dialog', () => ({
  useDialogControl: () => ({open: mockOpen}),
}))
jest.mock('#/components/icons/SquareArrowTopRight', () => ({
  SquareArrowTopRight_Stroke2_Corner0_Rounded: () => null,
}))
jest.mock('#/components/Typography', () => ({
  Text: jest.requireActual<typeof ReactNative>('react-native').Text,
}))
jest.mock('../SourceReaderDialog', () => ({
  SourceReaderDialog: jest.fn(() => null),
}))

const reader = jest.mocked(SourceReaderDialog)

beforeEach(() => {
  mockOpen.mockClear()
  reader.mockClear()
})

it.each([
  {
    uri: 'https://www.sefaria.org/Genesis.1.1',
    ref: 'Genesis.1.1',
  },
  {
    uri: 'https://sefaria.org.il/Genesis.1.1?lang=he#no-image',
    ref: 'Genesis.1.1',
  },
  {
    uri: 'https://www.sefaria.org/Genesis_1%3A1?lang=he',
    ref: 'Genesis 1:1',
  },
])('opens the reader using a source reference for $uri', ({uri, ref}) => {
  const screen = render(
    <TorahQuoteBlock uri={uri} quote="דברי תורה" refName="בראשית א׳:א׳" />,
  )

  expect(reader.mock.lastCall?.[0].sourceRef).toBe(ref)
  fireEvent.press(screen.getByLabelText('פתח מקור תורני: בראשית א׳:א׳'))
  expect(mockOpen).toHaveBeenCalledTimes(1)
  expect(screen.getByText('״דברי תורה״')).toBeTruthy()
})
