import {useEffect, useRef, useState} from 'react'
import {Pressable, View} from 'react-native'

import {getPhysicalTextAlignStyle} from '#/lib/strings/text-direction'
import {useIsRTL} from '#/locale/layoutDirection'
import {textInputWebEmitter} from '#/view/com/composer/text-input/textInputWebEmitter'
import {atoms as a, useTheme} from '#/alf'
import {Text} from '#/components/Typography'
import {detectTorahSources} from '../sefaria/linker'
import {type DetectedTorahSource} from '../sefaria/types'
import {
  formatTorahQuoteForInsertion,
  isTorahQuoteAlreadyIncluded,
} from '../sources/quoteBlock'
import {formatCanonicalHebrewRef} from '../util/bidi'

export function DetectedTorahSources({
  text,
  disabled,
  hasExistingEmbed,
  onSelectUri,
}: {
  text: string
  disabled?: boolean
  hasExistingEmbed?: boolean
  onSelectUri: (uri: string) => void
}) {
  const t = useTheme()
  const isRTL = useIsRTL()
  const [detection, setDetection] = useState<{
    text: string
    items: DetectedTorahSource[]
  }>()
  const items = !disabled && detection?.text === text ? detection.items : []
  const [expanded, setExpanded] = useState(false)
  const pendingInserts = useRef(new Set<string>())

  useEffect(() => {
    // Text updates are the acknowledgement that an insertion was applied.
    pendingInserts.current.clear()
    setExpanded(false)
    if (disabled || text.trim().length < 4) {
      setDetection(undefined)
      return
    }

    const abort = new AbortController()
    const timer = setTimeout(() => {
      void detectTorahSources(text, abort.signal)
        .then(results => {
          if (!abort.signal.aborted) {
            const seen = new Set<string>()
            setDetection({
              text,
              items: results
                .filter(item => {
                  const ref = item.ref.trim().toLowerCase()
                  if (seen.has(ref)) return false
                  seen.add(ref)
                  return true
                })
                .slice(0, 3),
            })
          }
        })
        .catch(err => {
          if (!abort.signal.aborted) {
            if (typeof __DEV__ !== 'undefined' && __DEV__) {
              // eslint-disable-next-line no-console
              console.warn('[DetectedTorahSources] detection error:', err)
            }
            setDetection(undefined)
          }
        })
    }, 700)

    return () => {
      clearTimeout(timer)
      abort.abort()
    }
  }, [disabled, text])

  if (!items.length) return null

  const handleInsert = (item: DetectedTorahSource) => {
    const key = item.ref.toLowerCase()
    if (
      pendingInserts.current.has(key) ||
      isTorahQuoteAlreadyIncluded(text, item)
    ) {
      return
    }
    // An immediate second press must not enqueue a duplicate before React
    // has committed the updated text and re-rendered the composer.
    pendingInserts.current.add(key)
    textInputWebEmitter.emit('insert-text', formatTorahQuoteForInsertion(item))
  }

  return (
    <View style={[a.mt_sm, a.gap_xs]}>
      {(expanded ? items : items.slice(0, 1)).map((item, index) => {
        const title = formatCanonicalHebrewRef(item.ref, item.heRef)
        return (
          <View
            key={`${item.ref}-${item.startChar}-${index}`}
            style={[
              a.p_sm,
              a.rounded_sm,
              a.border,
              t.atoms.border_contrast_low,
              {
                backgroundColor: t.name !== 'light' ? '#181714' : '#faf9f6',
                borderRightWidth: isRTL ? 3 : 1,
                borderLeftWidth: isRTL ? 1 : 3,
                borderRightColor: isRTL
                  ? t.palette.primary_500
                  : t.atoms.border_contrast_low.borderColor,
                borderLeftColor: isRTL
                  ? t.atoms.border_contrast_low.borderColor
                  : t.palette.primary_500,
              },
            ]}>
            <View
              style={[a.flex_row, a.align_center, a.justify_between, a.gap_sm]}>
              <View style={a.flex_1}>
                <Text
                  numberOfLines={1}
                  style={[
                    a.text_sm,
                    a.font_semi_bold,
                    {
                      ...getPhysicalTextAlignStyle(isRTL ? 'right' : 'left'),
                      writingDirection: isRTL ? 'rtl' : 'ltr',
                    },
                  ]}>
                  {title}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[
                    a.text_xs,
                    t.atoms.text_contrast_medium,
                    {
                      ...getPhysicalTextAlignStyle(isRTL ? 'right' : 'left'),
                      writingDirection: isRTL ? 'rtl' : 'ltr',
                    },
                  ]}>
                  זוהה מתוך: {item.matchedText}
                </Text>
              </View>

              {item.ambiguous && item.candidateRefs?.length ? null : (
                <View style={[a.flex_row, a.align_center, a.gap_2xs]}>
                  {!hasExistingEmbed ? (
                    <Pressable
                      testID="torahAttachSourceBtn"
                      accessibilityRole="button"
                      accessibilityLabel={`הצמד מקור ${title}`}
                      accessibilityHint="מצמיד את המקור התורני להודעה"
                      onPress={() => onSelectUri(item.uri)}
                      style={({pressed}) => [
                        a.px_sm,
                        a.py_xs,
                        a.rounded_xs,
                        {
                          backgroundColor: t.palette.primary_500,
                          opacity: pressed ? 0.75 : 1,
                        },
                      ]}>
                      <Text
                        style={[
                          a.text_xs,
                          a.font_semi_bold,
                          {color: '#FFFFFF'},
                        ]}>
                        הצמד
                      </Text>
                    </Pressable>
                  ) : null}

                  <Pressable
                    testID="torahInsertTextBtn"
                    accessibilityRole="button"
                    accessibilityLabel={`הוסף ציטוט של ${title} לטקסט`}
                    accessibilityHint="מוסיף ציטוט לתוך גוף ההודעה"
                    disabled={isTorahQuoteAlreadyIncluded(text, item)}
                    onPress={() => handleInsert(item)}
                    style={({pressed}) => [
                      a.px_sm,
                      a.py_xs,
                      a.rounded_xs,
                      a.border,
                      t.atoms.border_contrast_low,
                      {
                        backgroundColor: t.atoms.bg.backgroundColor,
                        opacity: pressed ? 0.75 : 1,
                      },
                    ]}>
                    <Text
                      style={[
                        a.text_xs,
                        a.font_semi_bold,
                        t.atoms.text_contrast_high,
                      ]}>
                      הוסף לטקסט
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>

            {/* Ambiguous candidates picker */}
            {item.ambiguous && item.candidateRefs?.length ? (
              <View
                style={[
                  a.mt_xs,
                  a.pt_xs,
                  a.border_t,
                  t.atoms.border_contrast_low,
                  a.gap_xs,
                ]}>
                <Text
                  style={[
                    a.text_2xs,
                    t.atoms.text_contrast_medium,
                    {
                      ...getPhysicalTextAlignStyle(isRTL ? 'right' : 'left'),
                      writingDirection: isRTL ? 'rtl' : 'ltr',
                    },
                  ]}>
                  זוהו מספר התאמות, בחר מקור:
                </Text>
                <View
                  style={[
                    a.flex_row,
                    a.flex_wrap,
                    a.gap_2xs,
                    {justifyContent: isRTL ? 'flex-end' : 'flex-start'},
                  ]}>
                  {item.candidateRefs.slice(0, 4).map(cand => (
                    <Pressable
                      key={cand.ref}
                      accessibilityRole="button"
                      onPress={() =>
                        hasExistingEmbed
                          ? handleInsert({
                              ...item,
                              ref: cand.ref,
                              heRef: cand.heRef,
                              uri: cand.uri,
                            })
                          : onSelectUri(cand.uri)
                      }
                      style={({pressed}) => [
                        a.px_xs,
                        a.py_2xs,
                        a.rounded_xs,
                        a.border,
                        t.atoms.border_contrast_medium,
                        {
                          backgroundColor: t.atoms.bg.backgroundColor,
                          opacity: pressed ? 0.65 : 1,
                        },
                      ]}>
                      <Text
                        style={[
                          a.text_xs,
                          a.font_semi_bold,
                          {
                            ...getPhysicalTextAlignStyle(
                              isRTL ? 'right' : 'left',
                            ),
                            writingDirection: isRTL ? 'rtl' : 'ltr',
                          },
                        ]}>
                        {formatCanonicalHebrewRef(cand.ref, cand.heRef)}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        )
      })}
      {items.length > 1 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            expanded ? 'הסתר מקורות נוספים' : 'הצג מקורות נוספים'
          }
          accessibilityHint="מציג או מסתיר מקורות תורניים נוספים שזוהו בטקסט"
          onPress={() => setExpanded(value => !value)}
          style={[a.py_xs, a.align_center]}>
          <Text style={[a.text_xs, t.atoms.text_contrast_medium]}>
            {expanded
              ? 'הסתר מקורות נוספים'
              : 'עוד ' + (items.length - 1) + ' מקורות שזוהו'}
          </Text>
        </Pressable>
      ) : null}
    </View>
  )
}
