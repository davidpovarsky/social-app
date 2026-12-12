/** Keep the expanded post inside the available reader body on short windows. */
export function getExpandedPanelHeight({
  windowHeight,
  collapsedHeight,
  bottomInset,
  availableHeight,
}: {
  windowHeight: number
  collapsedHeight: number
  bottomInset: number
  availableHeight?: number
}) {
  return Math.max(
    collapsedHeight,
    Math.min(
      520 + bottomInset,
      windowHeight * 0.65 + bottomInset,
      availableHeight ?? Infinity,
    ),
  )
}
