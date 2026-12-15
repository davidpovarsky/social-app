import {createRef} from 'react'
import {StyleSheet, type TextInput} from 'react-native'
import {fireEvent, render, screen} from '@testing-library/react-native'

import {TextDirectionContext} from '#/locale/textDirectionContext'
import * as TextField from './TextField'

jest.mock('#/env', () => ({IS_WEB: false, IS_NATIVE: true}))
jest.mock('#/alf', () => ({
  atoms: new Proxy(
    {},
    {get: (_target, key) => (key === 'text_md' ? {fontSize: 14} : {})},
  ),
  tokens: {space: {xs: 4, sm: 8}},
  useTheme: () => ({
    palette: {contrast_100: '#ddd', negative_300: '#f99'},
    atoms: {text: {color: '#111'}},
  }),
  useAlf: () => ({fonts: {family: 'system', scaleMultiplier: 1}}),
  flatten: (style: unknown) =>
    Object.assign({}, ...[style].flat(Infinity).filter(Boolean)),
  applyFonts: () => {},
  platform: () => undefined,
  web: () => undefined,
}))

it.each(['ltr', 'rtl'] as const)(
  'reserves the caller gutter in a standalone %s multiline field',
  direction => {
    render(
      <TextDirectionContext.Provider value={direction}>
        <TextField.Input
          label="Report details"
          multiline
          value="עברית mixed text 123"
          style={{paddingRight: 60}}
        />
      </TextDirectionContext.Provider>,
    )
    expect(
      StyleSheet.flatten(screen.getByLabelText('Report details').props.style),
    ).toMatchObject({paddingRight: 60})
  },
)

it('forwards standalone focus and blur callbacks once', () => {
  const onFocus = jest.fn()
  const onBlur = jest.fn()
  render(<TextField.Input label="Field" onFocus={onFocus} onBlur={onBlur} />)
  const input = screen.getByLabelText('Field')
  fireEvent(input, 'focus')
  fireEvent(input, 'blur')
  expect(onFocus).toHaveBeenCalledTimes(1)
  expect(onBlur).toHaveBeenCalledTimes(1)
})

it('forwards the standalone caller ref to the actual input', () => {
  const inputRef = createRef<React.ComponentRef<typeof TextInput>>()
  render(<TextField.Input label="Field" inputRef={inputRef} />)
  expect(inputRef.current).toBeTruthy()
})

it('retains caller styling and events inside an explicit root', () => {
  const onFocus = jest.fn()
  render(
    <TextField.Root>
      <TextField.Input
        label="Field"
        style={{paddingRight: 60}}
        onFocus={onFocus}
      />
    </TextField.Root>,
  )
  const input = screen.getByLabelText('Field')
  expect(StyleSheet.flatten(input.props.style)).toMatchObject({
    paddingRight: 60,
  })
  fireEvent(input, 'focus')
  expect(onFocus).toHaveBeenCalledTimes(1)
})
