import {act, cleanupAsync, renderHook} from '@testing-library/react-native'

import {useSourceReaderData} from '../useSourceReaderData'

function response(data: unknown) {
  return {
    status: 200,
    ok: true,
    headers: {get: () => null},
    json: () => Promise.resolve(data),
  } as unknown as Response
}

describe('reader loading through the real Sefaria request queue', () => {
  let fetchMock: jest.SpyInstance<
    ReturnType<typeof fetch>,
    Parameters<typeof fetch>
  >
  let requests: string[]
  let optionalPending: boolean

  beforeAll(() => {
    jest.useFakeTimers({now: Date.UTC(2026, 11, 13)})
  })

  beforeEach(() => {
    requests = []
    optionalPending = false
    fetchMock = jest.spyOn(globalThis, 'fetch').mockImplementation(input => {
      if (typeof input !== 'string') {
        throw new Error('Expected a string Sefaria request URL')
      }
      const path = new URL(input).pathname
      requests.push(path)
      if (path.startsWith('/api/ref/')) {
        const ref = decodeURIComponent(path.slice('/api/ref/'.length))
        return Promise.resolve(
          response({is_ref: true, normalized: ref, hebrew: ref}),
        )
      }
      if (path.startsWith('/api/v3/texts/')) {
        return Promise.resolve(
          response({
            versions: [
              {
                language: 'he',
                text: ['טקסט קריא ללא המתנה לכתב יד'],
                versionTitle: 'Synthetic reader version',
                license: 'Synthetic fixture',
              },
            ],
          }),
        )
      }
      if (path.startsWith('/api/manuscripts/')) {
        return optionalPending
          ? new Promise<Response>(() => {})
          : Promise.resolve(response([]))
      }
      return Promise.reject(new Error('Unexpected Sefaria request'))
    })
  })

  afterEach(async () => {
    await cleanupAsync()
    await act(async () => {
      await jest.advanceTimersByTimeAsync(16_000)
    })
    fetchMock.mockRestore()
  })

  afterAll(() => {
    jest.useRealTimers()
  })

  it('fetches source text once and derives metadata from that same response', async () => {
    const {result} = renderHook(() => useSourceReaderData('Genesis 1:1'))
    await act(async () => {
      await jest.advanceTimersByTimeAsync(5_000)
    })

    expect(result.current.isLoading).toBe(false)
    expect(result.current.error).toBeUndefined()
    expect(
      requests.filter(path => path.startsWith('/api/v3/texts/')),
    ).toHaveLength(1)
    expect(result.current.source?.preview).toBe('טקסט קריא ללא המתנה לכתב יד')
    expect(result.current.source?.versionTitle).toBe('Synthetic reader version')
    expect(result.current.source?.license).toBe('Synthetic fixture')
    expect(result.current.text?.versions?.[0].text).toEqual([
      'טקסט קריא ללא המתנה לכתב יד',
    ])
  })

  it('renders the source while an optional manuscript transport remains pending', async () => {
    optionalPending = true
    const {result} = renderHook(() => useSourceReaderData('Exodus 1:1'))
    await act(async () => {
      await jest.advanceTimersByTimeAsync(3_000)
    })

    expect(result.current.isLoading).toBe(false)
    expect(result.current.error).toBeUndefined()
    expect(result.current.text?.versions?.[0].text).toEqual([
      'טקסט קריא ללא המתנה לכתב יד',
    ])
    expect(result.current.manuscripts).toEqual([])
    expect(
      requests.filter(path => path.startsWith('/api/v3/texts/')),
    ).toHaveLength(1)
    expect(requests.at(-1)).toContain('/api/manuscripts/')
  })
})
