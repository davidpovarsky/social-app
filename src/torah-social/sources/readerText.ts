import {type SefariaTextResponse} from '../sefaria/types'

type ReaderLanguage = 'he' | 'en'

/** Flattens complete source text without truncating chapters or nested segments. */
function flattenText(value: unknown): string[] {
  if (typeof value === 'string') {
    const line = value.trim()
    return line ? [line] : []
  }
  if (Array.isArray(value)) return value.flatMap(flattenText)
  return []
}

function linesForLanguage(
  data: SefariaTextResponse | undefined,
  language: ReaderLanguage,
): string[] {
  const name = language === 'he' ? 'hebrew' : 'english'
  for (const version of data?.versions ?? []) {
    const versionLanguage = version.language?.trim().toLowerCase()
    if (versionLanguage !== language && versionLanguage !== name) continue
    const lines = flattenText(version.text)
    if (lines.length) return lines
  }
  return []
}

/** Falls back to readable text when the preferred language has no content. */
export function getReaderText(
  data: SefariaTextResponse | undefined,
  preferredLanguage: ReaderLanguage,
) {
  const hebrewLines = linesForLanguage(data, 'he')
  const englishLines = linesForLanguage(data, 'en')
  let language = preferredLanguage
  if (language === 'he' && !hebrewLines.length && englishLines.length) {
    language = 'en'
  } else if (language === 'en' && !englishLines.length && hebrewLines.length) {
    language = 'he'
  }

  return {
    hebrewLines,
    englishLines,
    language,
    lines: language === 'he' ? hebrewLines : englishLines,
  }
}
