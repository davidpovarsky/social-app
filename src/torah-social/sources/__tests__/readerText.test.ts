import {getReaderText} from '../readerText'

describe('source reader language and complete text', () => {
  it('shows English when the requested Hebrew version has no text', () => {
    const result = getReaderText(
      {
        versions: [
          {language: 'he', text: ['', [' ']]},
          {language: 'english', text: ['In the beginning']},
        ],
      },
      'he',
    )
    expect(result.language).toBe('en')
    expect(result.lines).toEqual(['In the beginning'])
  })

  it('shows Hebrew after an English preference meets a Hebrew-only source', () => {
    const result = getReaderText(
      {versions: [{language: 'hebrew', text: ['בראשית ברא']}]},
      'en',
    )
    expect(result.language).toBe('he')
    expect(result.lines).toEqual(['בראשית ברא'])
  })

  it('keeps the preferred language when both contain text', () => {
    const result = getReaderText(
      {
        versions: [
          {language: 'he', text: ['בראשית ברא']},
          {language: 'en', text: ['In the beginning']},
        ],
      },
      'en',
    )
    expect(result.language).toBe('en')
    expect(result.lines).toEqual(['In the beginning'])
  })

  it('uses a populated version when the first matching version is empty', () => {
    expect(
      getReaderText(
        {
          versions: [
            {language: 'he', text: []},
            {language: ' Hebrew ', text: ['טקסט זמין']},
          ],
        },
        'he',
      ).lines,
    ).toEqual(['טקסט זמין'])
  })

  it('keeps all nested segments of a long source in reading order', () => {
    const chapters = Array.from({length: 100}, (_, chapter) =>
      Array.from({length: 30}, (_, verse) => `פרק ${chapter} פסוק ${verse}`),
    )
    const result = getReaderText(
      {versions: [{language: 'he', text: chapters}]},
      'he',
    )
    expect(result.lines).toEqual(chapters.flat())
    expect(result.lines).toHaveLength(3000)
  })

  it('preserves mixed Hebrew and English content and ignores empty segments', () => {
    expect(
      getReaderText(
        {
          versions: [
            {language: 'he', text: ['  עיין Genesis 1:1  ', ['', null], 'אמן']},
          ],
        },
        'he',
      ).lines,
    ).toEqual(['עיין Genesis 1:1', 'אמן'])
  })

  it('returns an empty reading state when neither version is available', () => {
    expect(getReaderText(undefined, 'he').lines).toEqual([])
    expect(getReaderText({versions: []}, 'en').lines).toEqual([])
  })
})
