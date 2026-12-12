import {act, renderHook, waitFor} from '@testing-library/react-native'

import {getManuscripts, getText, resolveTorahSource} from '../../sefaria/api'
import {
  type SefariaManuscript,
  type SefariaTextResponse,
  type TorahSource,
} from '../../sefaria/types'
import {useSourceReaderData} from '../useSourceReaderData'

jest.mock('../../sefaria/api', () => ({
  getManuscripts: jest.fn(),
  getText: jest.fn(),
  resolveTorahSource: jest.fn(),
}))

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: Error) => void
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })
  return {promise, resolve, reject}
}

function sourceFor(ref: string): TorahSource {
  return {ref, heRef: ref, uri: `https://www.sefaria.org/${ref}`}
}

const firstRef = 'Genesis 1:1'
const nextRef = 'Exodus 1:1'
const primaryText: SefariaTextResponse = {
  versions: [{language: 'he', text: ['בראשית ברא']}],
}
const manuscript: SefariaManuscript = {
  manuscript_slug: 'test-manuscript',
  page_id: '1',
  image_url: 'https://example.com/manuscript.jpg',
  thumbnail_url: 'https://example.com/thumb.jpg',
}

describe('source reader request lifecycle', () => {
  beforeEach(() => {
    jest.resetAllMocks()
    jest
      .mocked(resolveTorahSource)
      .mockImplementation(ref => Promise.resolve(sourceFor(ref)))
    jest.mocked(getText).mockResolvedValue(primaryText)
    jest.mocked(getManuscripts).mockResolvedValue([])
  })

  it('shows the primary source before optional manuscripts finish loading', async () => {
    const optional = deferred<SefariaManuscript[]>()
    jest.mocked(getManuscripts).mockReturnValueOnce(optional.promise)
    const {result} = renderHook(() => useSourceReaderData(firstRef))

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.source?.ref).toBe(firstRef)
    expect(result.current.text).toBe(primaryText)
    expect(result.current.manuscripts).toEqual([])

    await act(async () => {
      optional.resolve([manuscript])
      await optional.promise
    })
    expect(result.current.manuscripts).toEqual([manuscript])
    expect(result.current.text).toBe(primaryText)
  })

  it('clears the old source and manuscripts while a new source loads or fails', async () => {
    jest.mocked(getManuscripts).mockResolvedValueOnce([manuscript])
    const {result, rerender} = renderHook(
      ({sourceRef}: {sourceRef: string}) => useSourceReaderData(sourceRef),
      {initialProps: {sourceRef: firstRef}},
    )
    await waitFor(() => expect(result.current.source?.ref).toBe(firstRef))
    await waitFor(() =>
      expect(result.current.manuscripts).toEqual([manuscript]),
    )

    const pending = deferred<SefariaTextResponse>()
    jest.mocked(getText).mockReturnValueOnce(pending.promise)
    jest.mocked(getManuscripts).mockRejectedValueOnce(new Error('unavailable'))
    rerender({sourceRef: nextRef})

    expect(result.current.isLoading).toBe(true)
    expect(result.current.source).toBeUndefined()
    expect(result.current.text).toBeUndefined()
    expect(result.current.manuscripts).toEqual([])

    act(() => pending.reject(new Error('offline')))
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.error?.message).toBe('offline')
    expect(result.current.source).toBeUndefined()
    expect(result.current.text).toBeUndefined()
    expect(result.current.manuscripts).toEqual([])
  })

  it('ignores late responses from a superseded source even if transport ignores abort', async () => {
    const oldSource = deferred<TorahSource>()
    const oldText = deferred<SefariaTextResponse>()
    const oldManuscripts = deferred<SefariaManuscript[]>()
    jest.mocked(resolveTorahSource).mockReturnValueOnce(oldSource.promise)
    jest.mocked(getText).mockReturnValueOnce(oldText.promise)
    jest.mocked(getManuscripts).mockReturnValueOnce(oldManuscripts.promise)
    const {result, rerender} = renderHook(
      ({sourceRef}: {sourceRef: string}) => useSourceReaderData(sourceRef),
      {initialProps: {sourceRef: firstRef}},
    )
    const oldSignal = jest.mocked(getText).mock.calls[0][1]

    rerender({sourceRef: nextRef})
    await waitFor(() => expect(result.current.source?.ref).toBe(nextRef))
    expect(oldSignal?.aborted).toBe(true)

    await act(async () => {
      oldSource.resolve(sourceFor(firstRef))
      oldText.resolve({versions: [{language: 'he', text: ['ישן']}]})
      oldManuscripts.resolve([manuscript])
      await Promise.all([
        oldSource.promise,
        oldText.promise,
        oldManuscripts.promise,
      ])
    })
    expect(result.current.source?.ref).toBe(nextRef)
    expect(result.current.text).toBe(primaryText)
    expect(result.current.manuscripts).toEqual([])
    expect(result.current.error).toBeUndefined()
  })

  it('retries a failed source without closing the reader or changing its ref', async () => {
    jest.mocked(getText).mockRejectedValueOnce(new Error('offline'))
    const {result} = renderHook(() => useSourceReaderData(firstRef))
    await waitFor(() => expect(result.current.error?.message).toBe('offline'))
    const oldSignal = jest.mocked(getText).mock.calls[0][1]
    const retryText = deferred<SefariaTextResponse>()
    jest.mocked(getText).mockReturnValueOnce(retryText.promise)

    act(() => result.current.retry())
    expect(result.current.isLoading).toBe(true)
    expect(result.current.error).toBeUndefined()
    expect(oldSignal?.aborted).toBe(true)

    await act(async () => {
      retryText.resolve(primaryText)
      await retryText.promise
    })
    expect(result.current.source?.ref).toBe(firstRef)
    expect(result.current.text).toBe(primaryText)
    expect(result.current.error).toBeUndefined()
    expect(result.current.isLoading).toBe(false)
    expect(getText).toHaveBeenCalledTimes(2)
    expect(jest.mocked(getText).mock.calls[1][0]).toBe(firstRef)
  })

  it('keeps primary content readable when manuscripts fail independently', async () => {
    jest.mocked(getManuscripts).mockRejectedValueOnce(new Error('unavailable'))
    const {result} = renderHook(() => useSourceReaderData(firstRef))

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.source?.ref).toBe(firstRef)
    expect(result.current.text).toBe(primaryText)
    expect(result.current.error).toBeUndefined()
    expect(result.current.manuscripts).toEqual([])
  })

  it('aborts outstanding primary and optional requests when the reader unmounts', () => {
    jest
      .mocked(getText)
      .mockReturnValueOnce(deferred<SefariaTextResponse>().promise)
    jest
      .mocked(getManuscripts)
      .mockReturnValueOnce(deferred<SefariaManuscript[]>().promise)
    const {unmount} = renderHook(() => useSourceReaderData(firstRef))
    const primarySignal = jest.mocked(getText).mock.calls[0][1]
    const optionalSignal = jest.mocked(getManuscripts).mock.calls[0][1]

    unmount()
    expect(primarySignal?.aborted).toBe(true)
    expect(optionalSignal?.aborted).toBe(true)
  })
})
