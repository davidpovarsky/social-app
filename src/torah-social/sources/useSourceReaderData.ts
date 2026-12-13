import {useEffect, useState} from 'react'

import {getManuscripts, getSourceReaderContent} from '../sefaria/api'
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
export function useSourceReaderData(sourceRef: string, enabled = true) {
  const [attempt, setAttempt] = useState(0)
  const [data, setData] = useState<ReaderData>()

  useEffect(() => {
    if (!enabled) {
      setData(undefined)
      return
    }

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

    void getSourceReaderContent(sourceRef, abort.signal)
      .then(({source, text}) => {
        if (abort.signal.aborted) return
        updateCurrent({source, text, isLoading: false})

        /* Optional requests share the rate-limited queue with primary text.
         * Start them only after the source is readable, using its canonical ref.
         */
        void getManuscripts(source.ref, abort.signal)
          .then(manuscripts => updateCurrent({manuscripts}))
          .catch(() => {
            // Optional content must not hide the primary source.
          })
      })
      .catch(error => {
        updateCurrent({
          isLoading: false,
          error: error instanceof Error ? error : new Error(''),
        })
      })

    return () => abort.abort()
  }, [sourceRef, attempt, enabled])

  // Hide previous content in the render before the new effect has started.
  const current =
    enabled && data?.sourceRef === sourceRef && data.attempt === attempt
      ? data
      : undefined

  return {
    source: current?.source,
    text: current?.text,
    manuscripts: current?.manuscripts ?? [],
    error: current?.error,
    isLoading: enabled && (current?.isLoading ?? true),
    retry: () => setAttempt(value => value + 1),
  }
}
