import {
  areSefariaRefsEqual,
  areSefariaUrisEqual,
  cleanSefariaUri,
  hasNoImageParam,
  isSefariaEmbed,
  isSefariaSourceUri,
  normalizeSefariaRef,
  refFromSefariaUri,
} from '../url'

describe('Torah Social — Sefaria URL & Ref Normalization', () => {
  describe('isSefariaSourceUri & hasNoImageParam', () => {
    it('detects valid Sefaria source URIs', () => {
      expect(isSefariaSourceUri('https://www.sefaria.org/Berakhot.2b')).toBe(
        true,
      )
      expect(isSefariaSourceUri('https://google.com')).toBe(false)
    })
    it('detects no-image flag in uri', () => {
      expect(
        hasNoImageParam('https://www.sefaria.org/Berakhot.2b#no-image'),
      ).toBe(true)
      expect(hasNoImageParam('https://www.sefaria.org/Berakhot.2b')).toBe(false)
    })
  })

  describe('cleanSefariaUri', () => {
    it('normalizes trailing slashes', () => {
      expect(cleanSefariaUri('https://www.sefaria.org/Berakhot.2b/')).toBe(
        'https://www.sefaria.org/Berakhot.2b',
      )
    })

    it('strips image flags and fragments', () => {
      expect(cleanSefariaUri('https://sefaria.org/Berakhot.2b#no-image')).toBe(
        'https://www.sefaria.org/Berakhot.2b',
      )
      expect(
        cleanSefariaUri('https://www.sefaria.org/Berakhot.2b?noimg=1'),
      ).toBe('https://www.sefaria.org/Berakhot.2b')
    })

    it('normalizes host to www.sefaria.org', () => {
      expect(cleanSefariaUri('https://sefaria.org/Genesis.1.1')).toBe(
        'https://www.sefaria.org/Genesis.1.1',
      )
      expect(cleanSefariaUri('http://www.sefaria.org/Genesis.1.1/')).toBe(
        'https://www.sefaria.org/Genesis.1.1',
      )
    })
  })

  describe('areSefariaUrisEqual', () => {
    it('recognizes URIs differing only by trailing slash, host, or flags as equal', () => {
      expect(
        areSefariaUrisEqual(
          'https://sefaria.org/Rosh_Hashanah.22b/',
          'https://www.sefaria.org/Rosh_Hashanah.22b#no-image',
        ),
      ).toBe(true)
    })

    it('compares encoded chapter and verse forms as the same source', () => {
      expect(
        areSefariaUrisEqual(
          'https://www.sefaria.org/Genesis.1.1',
          'https://sefaria.org.il/Genesis_1%3A1?lang=he',
        ),
      ).toBe(true)
    })

    it('keeps other hosts and distinct verses separate', () => {
      expect(
        areSefariaUrisEqual(
          'https://example.com/Genesis.1.1',
          'https://www.sefaria.org/Genesis.1.1',
        ),
      ).toBe(false)
      expect(
        areSefariaUrisEqual(
          'https://www.sefaria.org/Genesis.1.1',
          'https://www.sefaria.org/Genesis.1.10',
        ),
      ).toBe(false)
    })
  })

  describe('normalizeSefariaRef & areSefariaRefsEqual', () => {
    it('normalizes dots and underscores to spaces', () => {
      expect(normalizeSefariaRef('Rosh_Hashanah.22b')).toBe('rosh hashanah 22b')
      expect(normalizeSefariaRef('Rosh_Hashanah_22b')).toBe('rosh hashanah 22b')
      expect(normalizeSefariaRef('Rosh Hashanah 22b')).toBe('rosh hashanah 22b')
    })

    it('considers variants of the same ref equal', () => {
      expect(
        areSefariaRefsEqual('Rosh_Hashanah.22b', 'Rosh Hashanah 22b'),
      ).toBe(true)
      expect(
        areSefariaRefsEqual('Rosh_Hashanah_22b', 'Rosh_Hashanah.22b'),
      ).toBe(true)
    })

    it('normalizes encoded chapter and verse refs and display direction marks', () => {
      expect(areSefariaRefsEqual('Genesis%201%3A1', 'Genesis.1.1')).toBe(true)
      expect(areSefariaRefsEqual('\u2068בראשית א:א\u2069', 'בראשית א.א')).toBe(
        true,
      )
    })

    it('retains malformed percent sequences rather than throwing or dropping text', () => {
      expect(normalizeSefariaRef('Genesis%ZZ 1:1')).toBe('genesis%zz 1 1')
      expect(normalizeSefariaRef('Genesis% 1:1')).toBe('genesis% 1 1')
    })

    it('does not treat empty references as equal', () => {
      expect(areSefariaRefsEqual(' ', '\t')).toBe(false)
      expect(areSefariaRefsEqual('\u2068\u2069', ' ')).toBe(false)
    })
  })

  describe('refFromSefariaUri', () => {
    it('extracts ref from various Sefaria URL structures', () => {
      expect(refFromSefariaUri('https://www.sefaria.org/Berakhot.2b/')).toBe(
        'Berakhot.2b',
      )
      expect(
        refFromSefariaUri('https://sefaria.org/Rosh_Hashanah.22b#no-image'),
      ).toBe('Rosh Hashanah.22b')
    })
  })

  describe('isSefariaEmbed', () => {
    it('validates external embed structures correctly', () => {
      expect(
        isSefariaEmbed({
          $type: 'app.bsky.embed.external#view',
          external: {uri: 'https://www.sefaria.org/Berakhot.2b'},
        }),
      ).toBe(true)

      expect(
        isSefariaEmbed({
          $type: 'app.bsky.embed.external#view',
          external: {uri: 'https://example.com/not-sefaria'},
        }),
      ).toBe(false)

      expect(isSefariaEmbed(null)).toBe(false)
      expect(isSefariaEmbed({})).toBe(false)
    })
  })
})
