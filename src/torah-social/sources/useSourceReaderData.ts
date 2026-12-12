import {useEffect, useState} from 'react'

import {getManuscripts, getText, resolveTorahSource} from '../sefaria/api'
import {
  type SefariaManuscript,
  type SefariaTextResponse,
  type TorahSource,
} from '../sefaria/types'

type ReaderData = {
  sourceRef: string
  attempt: number
  isLoading: boolean
  source?: TorahSource
  text?: SefariaTextResponse
  manuscripts: SefariaManuscript[]
  error?: Error
}

/** Keeps metadata, text, and optional manuscripts scoped to one reader request. */
export function useSourceReaderData(sourceRef: string) {
  const [attempt, setAttempt] = useState(0)
  const [data, setData] = useState<ReaderData>()

  useEffect(() => {
    const abort = new AbortController()
    setData({sourceRef, attempt, isLoading: true, manuscripts: []})

    function updateCurrent(update: Partial<ReaderData>) {
      if (abort.signal.aborted) return
      setData(current =>
        current?.sourceRef === sourceRef && current.attempt === attempt
          ? {...current, ...update}
          : current,
      )
    }

    void Promise.all([
      resolveTorahSource(sourceRef, abort.signal),
      getText(sourceRef, abort.signal),
    ])
      .then(([source, text]) => {
        updateCurrent({source, text, isLoading: false})
      })
      .catch(error => {
        updateCurrent({
          isLoading: false,
          error: error instanceof Error ? error : new Error(''),
        })
      })

    void getManuscripts(sourceRef, abort.signal)
      .then(manuscripts => updateCurrent({manuscripts}))
      .catch(() => {
        // Optional content must not hide the primary source or an actionable error.
      })

    return () => abort.abort()
  }, [sourceRef, attempt])

  // Hide previous content in the render before the new effect has started.
  const current =
    data?.sourceRef === sourceRef && data.attempt === attempt ? data : undefined

  return {
    source: current?.source,
    text: current?.text,
    manuscripts: current?.manuscripts ?? [],
    error: current?.error,
    isLoading: current?.isLoading ?? true,
    retry: () => setAttempt(value => value + 1),
  }
}
