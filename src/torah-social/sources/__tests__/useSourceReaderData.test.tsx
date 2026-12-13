import {act, renderHook, waitFor} from '@testing-library/react-native'

import {getManuscripts, getSourceReaderContent} from '../../sefaria/api'
import {
  type SefariaManuscript,
  type SefariaTextResponse,
  type TorahSource,
} from '../../sefaria/types'
import {useSourceReaderData} from '../useSourceReaderData'

jest.mock('../../sefaria/api', () => ({
  getManuscripts: jest.fn(),
  getSourceReaderContent: jest.fn(),
}))

type ReaderContent = Awaited<ReturnType<typeof getSourceReaderContent>>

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
      .mocked(getSourceReaderContent)
      .mockImplementation(ref =>
        Promise.resolve({source: sourceFor(ref), text: primaryText}),
      )
    jest.mocked(getManuscripts).mockResolvedValue([])
  })

  it('keeps a closed reader idle through ref changes and retries, then loads when opened', async () => {
    const {result, rerender} = renderHook(
      ({sourceRef, enabled}: {sourceRef: string; enabled: boolean}) =>
        useSourceReaderData(sourceRef, enabled),
      {initialProps: {sourceRef: firstRef, enabled: false}},
    )
    expect(result.current.isLoading).toBe(false)
    expect(result.current.source).toBeUndefined()
    act(() => result.current.retry())
    rerender({sourceRef: nextRef, enabled: false})
    expect(getSourceReaderContent).not.toHaveBeenCalled()
    expect(getManuscripts).not.toHaveBeenCalled()

    rerender({sourceRef: nextRef, enabled: true})
    await waitFor(() => expect(result.current.source?.ref).toBe(nextRef))
    expect(getSourceReaderContent).toHaveBeenCalledTimes(1)
    expect(jest.mocked(getSourceReaderContent).mock.calls[0][0]).toBe(nextRef)
  })

  it('cancels primary loading on close and rejects its late response after reopening', async () => {
    const oldContent = deferred<ReaderContent>()
    jest.mocked(getSourceReaderContent).mockReturnValueOnce(oldContent.promise)
    const {result, rerender} = renderHook(
      ({enabled}: {enabled: boolean}) => useSourceReaderData(firstRef, enabled),
      {initialProps: {enabled: true}},
    )
    const oldSignal = jest.mocked(getSourceReaderContent).mock.calls[0][1]

    rerender({enabled: false})
    expect(oldSignal?.aborted).toBe(true)
    expect(result.current.isLoading).toBe(false)
    expect(result.current.text).toBeUndefined()
    expect(getManuscripts).not.toHaveBeenCalled()

    rerender({enabled: true})
    await waitFor(() => expect(result.current.text).toBe(primaryText))
    await act(async () => {
      oldContent.resolve({
        source: sourceFor(firstRef),
        text: {versions: [{language: 'he', text: ['ישן']}]},
      })
      await oldContent.promise
    })
    expect(result.current.text).toBe(primaryText)
    expect(getSourceReaderContent).toHaveBeenCalledTimes(2)
    expect(getManuscripts).toHaveBeenCalledTimes(1)
  })

  it('cancels optional loading on close, clears the view and refreshes on reopen', async () => {
    const oldOptional = deferred<SefariaManuscript[]>()
    jest.mocked(getManuscripts).mockReturnValueOnce(oldOptional.promise)
    const {result, rerender} = renderHook(
      ({enabled}: {enabled: boolean}) => useSourceReaderData(firstRef, enabled),
      {initialProps: {enabled: true}},
    )
    await waitFor(() => expect(result.current.text).toBe(primaryText))
    const oldSignal = jest.mocked(getManuscripts).mock.calls[0][1]

    rerender({enabled: false})
    expect(oldSignal?.aborted).toBe(true)
    expect(result.current.text).toBeUndefined()
    expect(result.current.source).toBeUndefined()
    expect(result.current.manuscripts).toEqual([])
    expect(result.current.isLoading).toBe(false)

    rerender({enabled: true})
    await waitFor(() => expect(result.current.text).toBe(primaryText))
    await act(async () => {
      oldOptional.resolve([manuscript])
      await oldOptional.promise
    })
    expect(result.current.manuscripts).toEqual([])
    expect(getSourceReaderContent).toHaveBeenCalledTimes(2)
    expect(getManuscripts).toHaveBeenCalledTimes(2)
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

    const pending = deferred<ReaderContent>()
    jest.mocked(getSourceReaderContent).mockReturnValueOnce(pending.promise)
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
    const oldContent = deferred<ReaderContent>()
    jest.mocked(getSourceReaderContent).mockReturnValueOnce(oldContent.promise)
    const {result, rerender} = renderHook(
      ({sourceRef}: {sourceRef: string}) => useSourceReaderData(sourceRef),
      {initialProps: {sourceRef: firstRef}},
    )
    const oldSignal = jest.mocked(getSourceReaderContent).mock.calls[0][1]

    rerender({sourceRef: nextRef})
    await waitFor(() => expect(result.current.source?.ref).toBe(nextRef))
    expect(oldSignal?.aborted).toBe(true)

    await act(async () => {
      oldContent.resolve({
        source: sourceFor(firstRef),
        text: {versions: [{language: 'he', text: ['ישן']}]},
      })
      await oldContent.promise
    })
    expect(result.current.source?.ref).toBe(nextRef)
    expect(result.current.text).toBe(primaryText)
    expect(result.current.manuscripts).toEqual([])
    expect(result.current.error).toBeUndefined()
    expect(getManuscripts).toHaveBeenCalledTimes(1)
    expect(jest.mocked(getManuscripts).mock.calls[0][0]).toBe(nextRef)
  })

  it('retries a failed source without closing the reader or changing its ref', async () => {
    jest
      .mocked(getSourceReaderContent)
      .mockRejectedValueOnce(new Error('offline'))
    const {result} = renderHook(() => useSourceReaderData(firstRef))
    await waitFor(() => expect(result.current.error?.message).toBe('offline'))
    const oldSignal = jest.mocked(getSourceReaderContent).mock.calls[0][1]
    const retryText = deferred<ReaderContent>()
    jest.mocked(getSourceReaderContent).mockReturnValueOnce(retryText.promise)

    act(() => result.current.retry())
    expect(result.current.isLoading).toBe(true)
    expect(result.current.error).toBeUndefined()
    expect(oldSignal?.aborted).toBe(true)

    await act(async () => {
      retryText.resolve({source: sourceFor(firstRef), text: primaryText})
      await retryText.promise
    })
    expect(result.current.source?.ref).toBe(firstRef)
    expect(result.current.text).toBe(primaryText)
    expect(result.current.error).toBeUndefined()
    expect(result.current.isLoading).toBe(false)
    expect(getSourceReaderContent).toHaveBeenCalledTimes(2)
    expect(jest.mocked(getSourceReaderContent).mock.calls[1][0]).toBe(firstRef)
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

  it('aborts pending primary loading without starting manuscripts on unmount', () => {
    jest
      .mocked(getSourceReaderContent)
      .mockReturnValueOnce(deferred<ReaderContent>().promise)
    const {unmount} = renderHook(() => useSourceReaderData(firstRef))
    const primarySignal = jest.mocked(getSourceReaderContent).mock.calls[0][1]

    unmount()
    expect(primarySignal?.aborted).toBe(true)
    expect(getManuscripts).not.toHaveBeenCalled()
  })

  it('aborts optional loading after the primary source is readable', async () => {
    jest
      .mocked(getManuscripts)
      .mockReturnValueOnce(deferred<SefariaManuscript[]>().promise)
    const {result, unmount} = renderHook(() => useSourceReaderData(firstRef))
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    const optionalSignal = jest.mocked(getManuscripts).mock.calls[0][1]

    unmount()
    expect(optionalSignal?.aborted).toBe(true)
  })

  it('starts optional loading with the canonical ref only after primary content', async () => {
    const pending = deferred<ReaderContent>()
    jest.mocked(getSourceReaderContent).mockReturnValueOnce(pending.promise)
    const {result} = renderHook(() => useSourceReaderData('בראשית א׳'))
    expect(result.current.isLoading).toBe(true)
    expect(getManuscripts).not.toHaveBeenCalled()

    await act(async () => {
      pending.resolve({source: sourceFor(firstRef), text: primaryText})
      await pending.promise
    })
    expect(result.current.isLoading).toBe(false)
    expect(jest.mocked(getManuscripts).mock.calls[0][0]).toBe(firstRef)
  })

  it('ignores late manuscripts from a previously readable source', async () => {
    const oldOptional = deferred<SefariaManuscript[]>()
    jest.mocked(getManuscripts).mockReturnValueOnce(oldOptional.promise)
    const {result, rerender} = renderHook(
      ({sourceRef}: {sourceRef: string}) => useSourceReaderData(sourceRef),
      {initialProps: {sourceRef: firstRef}},
    )
    await waitFor(() => expect(result.current.source?.ref).toBe(firstRef))
    const oldSignal = jest.mocked(getManuscripts).mock.calls[0][1]
    rerender({sourceRef: nextRef})
    await waitFor(() => expect(result.current.source?.ref).toBe(nextRef))
    expect(oldSignal?.aborted).toBe(true)

    await act(async () => {
      oldOptional.resolve([manuscript])
      await oldOptional.promise
    })
    expect(result.current.manuscripts).toEqual([])
    expect(result.current.source?.ref).toBe(nextRef)
  })
})
