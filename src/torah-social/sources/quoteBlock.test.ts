import {type TorahSource} from '../sefaria/types'
import {
  formatTorahQuoteForInsertion,
  hasTorahQuoteBlock,
  isTorahQuoteAlreadyIncluded,
  parseTorahQuoteBlocks,
} from './quoteBlock'

const source: TorahSource = {
  ref: 'Rosh Hashanah 22b',
  heRef: 'ראש השנה כ״ב ע״ב',
  uri: 'https://www.sefaria.org/Rosh_Hashanah.22b',
  preview: 'מצאו ולא ידעו מה לעשות',
}

describe('Torah quote insertion', () => {
  it('inserts a short, readable quote without pasting another link', () => {
    const text = formatTorahQuoteForInsertion(source)
    expect(text).toContain('״מצאו ולא ידעו מה לעשות״')
    expect(text).toContain('ראש השנה כ״ב ע״ב')
    expect(text).not.toContain('https://')
    expect(text).not.toContain('www.sefaria.org')
  })

  it('detects the same quote after insertion and prevents duplicates', () => {
    const text = 'הודעה שלי' + formatTorahQuoteForInsertion(source)
    expect(isTorahQuoteAlreadyIncluded(text, source)).toBe(true)
    expect(isTorahQuoteAlreadyIncluded('פוסט חדש', source)).toBe(false)
  })

  it('recognizes an already-inserted legacy Sefaria URL', () => {
    expect(
      isTorahQuoteAlreadyIncluded(
        'https://www.sefaria.org/Rosh_Hashanah.22b',
        source,
      ),
    ).toBe(true)
  })

  it.each([
    '— Genesis 1:10',
    'מקור: Genesis 1:10',
    '— Genesis 1:1-10',
    'https://www.sefaria.org/Genesis.1.10',
    'https://www.sefaria.org/Genesis.1.1-10',
  ])('does not suppress a distinct verse or range in %s', text => {
    expect(
      isTorahQuoteAlreadyIncluded(text, {
        ref: 'Genesis 1:1',
        heRef: 'בראשית א:א',
        uri: 'https://www.sefaria.org/Genesis.1.1',
      }),
    ).toBe(false)
  })

  it.each([
    '— Genesis%201%3A1',
    'מקור: Genesis.1.1',
    '— \u2068בראשית א:א\u2069',
    '(https://sefaria.org.il/Genesis_1%3A1?lang=he#no-image).',
  ])('recognizes a complete equivalent citation or link in %s', text => {
    expect(
      isTorahQuoteAlreadyIncluded(text, {
        ref: 'Genesis 1:1',
        heRef: 'בראשית א:א',
        uri: 'https://www.sefaria.org/Genesis.1.1',
      }),
    ).toBe(true)
  })

  it.each([
    'https://example.com/Rosh_Hashanah.22b',
    'Rosh_Hashanah.22b is the filename I saved',
    '— another citation\nI will read Rosh Hashanah 22b later',
  ])(
    'does not mistake unrelated prose or links for an inserted quote: %s',
    text => {
      expect(isTorahQuoteAlreadyIncluded(text, source)).toBe(false)
    },
  )

  it('preserves and compares a malformed pasted ref without throwing', () => {
    const malformed = {...source, ref: 'Genesis%ZZ 1:1', heRef: '', uri: ''}
    const inserted = formatTorahQuoteForInsertion(malformed)
    expect(inserted).toContain('— Genesis%ZZ 1:1')
    expect(isTorahQuoteAlreadyIncluded(inserted, malformed)).toBe(true)
    expect(isTorahQuoteAlreadyIncluded('unrelated text', malformed)).toBe(false)
  })

  it('works without excerpt and keeps overly long excerpts compact', () => {
    const noExcerpt = formatTorahQuoteForInsertion({
      ...source,
      preview: undefined,
    })
    expect(noExcerpt).toContain('מקור: ראש השנה כ״ב ע״ב')
    const long = formatTorahQuoteForInsertion({
      ...source,
      preview: 'א'.repeat(400),
    })
    expect(long.length).toBeLessThan(200)
  })

  it('keeps old linked Torah quote blocks readable', () => {
    const old =
      '> ״דברי תורה״\n(📖 ברכות · https://www.sefaria.org/Berakhot.22b)'
    expect(hasTorahQuoteBlock(old)).toBe(true)
  })
})

describe('legacy Torah quote blocks', () => {
  it.each([
    'https://www.sefaria.org/Berakhot.22b',
    'https://sefaria.org.il/Berakhot.22b',
    'http://www.sefaria.org.il/Berakhot.22b?lang=he#no-image',
    'HTTPS://WWW.SEFARIA.ORG/Berakhot.22b',
  ])(
    'renders official source links and preserves surrounding prose: %s',
    uri => {
      const text = `הקדמה\n> ״דברי תורה״\n(📖 ברכות · ${uri})\nסיום`

      expect(hasTorahQuoteBlock(text)).toBe(true)
      expect(hasTorahQuoteBlock(text)).toBe(true)
      expect(parseTorahQuoteBlocks(text)).toEqual([
        {type: 'text', content: 'הקדמה'},
        {type: 'quote', quote: 'דברי תורה', refName: 'ברכות', uri},
        {type: 'text', content: 'סיום'},
      ])
    },
  )

  it.each([
    'https://example.test/Berakhot.22b',
    'https://sefaria.org.example.test/Berakhot.22b',
  ])('keeps other hosts as ordinary text: %s', uri => {
    const text = `> ״דברי תורה״\n(📖 ברכות · ${uri})`

    expect(hasTorahQuoteBlock(text)).toBe(false)
    expect(parseTorahQuoteBlocks(text)).toEqual([{type: 'text', content: text}])
  })
})
