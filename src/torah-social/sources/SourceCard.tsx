import {useEffect, useState} from 'react'
import {Pressable, type StyleProp, View, type ViewStyle} from 'react-native'
import {Image} from 'expo-image'

import {getPhysicalTextAlignStyle} from '#/lib/strings/text-direction'
import {useIsRTL} from '#/locale/layoutDirection'
import {atoms as a, useTheme} from '#/alf'
import * as Dialog from '#/components/Dialog'
import {
  ChevronLeft_Stroke2_Corner0_Rounded as ChevronLeft,
  ChevronRight_Stroke2_Corner0_Rounded as ChevronRight,
} from '#/components/icons/Chevron'
import {Text} from '#/components/Typography'
import {type app} from '#/lexicons'
import {resolveTorahSource} from '../sefaria/api'
import {type TorahSource} from '../sefaria/types'
import {formatCanonicalHebrewRef} from '../util/bidi'
import {SourceReaderDialog} from './SourceReaderDialog'
import {hasNoImageParam, refFromSefariaUri} from './url'

export function TorahSourceCard({
  uri,
  fallbackTitle,
  fallbackDescription,
  post,
  style,
  onOpen,
}: {
  uri: string
  fallbackTitle?: string
  fallbackDescription?: string
  post?: app.bsky.feed.defs.PostView
  style?: StyleProp<ViewStyle>
  onOpen?: () => void
}) {
  const t = useTheme()
  const isRTL = useIsRTL()
  const reader = Dialog.useDialogControl()
  const sourceRef = refFromSefariaUri(uri)
  const [loadedSource, setLoadedSource] = useState<{
    ref: string
    data: TorahSource
  }>()
  const [failedImage, setFailedImage] = useState<{
    ref: string
    uri: string
  }>()
  const source =
    loadedSource && loadedSource.ref === sourceRef
      ? loadedSource.data
      : undefined

  useEffect(() => {
    if (!sourceRef) return
    const abort = new AbortController()
    void resolveTorahSource(sourceRef, abort.signal)
      .then(data => {
        if (!abort.signal.aborted) setLoadedSource({ref: sourceRef, data})
      })
      .catch(() => {})
    return () => abort.abort()
  }, [sourceRef])

  if (!sourceRef) return null

  const title = source
    ? formatCanonicalHebrewRef(source.ref, source.heRef)
    : fallbackTitle || sourceRef
  const preview =
    source?.preview ||
    (fallbackDescription === 'מקור תורני ב־Sefaria'
      ? undefined
      : fallbackDescription)
  const allowImage = !hasNoImageParam(uri)
  const imageUrl = source?.imageUrl
  const imageError =
    failedImage?.ref === sourceRef && failedImage.uri === imageUrl
  const showImage = Boolean(allowImage && imageUrl && !imageError)
  const ChevronIcon = isRTL ? ChevronLeft : ChevronRight

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`מקור: ${title}`}
        accessibilityHint="פותח את המקור התורני לקריאה"
        onPress={() => {
          onOpen?.()
          reader.open()
        }}
        style={({pressed}) => [
          a.mt_sm,
          a.rounded_sm,
          a.border,
          a.overflow_hidden,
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
            opacity: pressed ? 0.75 : 1,
          },
          style,
        ]}>
        <View style={[a.p_md, a.gap_xs]}>
          <View style={[a.flex_row, a.gap_md, a.align_center]}>
            {showImage && imageUrl ? (
              <View
                style={[
                  a.rounded_xs,
                  a.overflow_hidden,
                  a.border,
                  t.atoms.border_contrast_low,
                  {
                    width: 64,
                    height: 64,
                    backgroundColor: t.palette.contrast_50,
                  },
                ]}>
                <Image
                  source={{uri: imageUrl}}
                  style={[a.w_full, a.h_full]}
                  contentFit="cover"
                  accessibilityLabel={`תמונת מקור: ${title}`}
                  accessibilityHint="מציג תמונת מקור"
                  onError={() =>
                    setFailedImage({ref: sourceRef, uri: imageUrl})
                  }
                />
              </View>
            ) : null}

            <View style={[a.flex_1, a.gap_2xs]}>
              <Text
                numberOfLines={2}
                style={[
                  a.text_md,
                  a.font_semi_bold,
                  {
                    ...getPhysicalTextAlignStyle('right'),
                    writingDirection: 'rtl',
                  },
                ]}>
                {title}
              </Text>

              {preview ? (
                <Text
                  numberOfLines={3}
                  style={[
                    a.text_sm,
                    a.leading_snug,
                    t.atoms.text_contrast_high,
                    {
                      ...getPhysicalTextAlignStyle('right'),
                      writingDirection: 'rtl',
                    },
                  ]}>
                  {preview}
                </Text>
              ) : null}
            </View>
          </View>

          {/* Bottom metadata and quiet action row */}
          <View
            style={[
              a.flex_row,
              a.align_center,
              a.justify_between,
              a.pt_xs,
              a.border_t,
              t.atoms.border_contrast_low,
            ]}>
            <View style={[a.flex_row, a.align_center, a.gap_2xs]}>
              <Text style={[a.text_xs, t.atoms.text_contrast_medium]}>
                ספריא
              </Text>
              <ChevronIcon size="xs" style={t.atoms.text_contrast_medium} />
            </View>

            {source?.category ? (
              <Text
                numberOfLines={1}
                style={[a.text_xs, t.atoms.text_contrast_medium]}>
                {source.category}
              </Text>
            ) : (
              <View />
            )}
          </View>
        </View>
      </Pressable>
      <SourceReaderDialog control={reader} sourceRef={sourceRef} post={post} />
    </>
  )
}
