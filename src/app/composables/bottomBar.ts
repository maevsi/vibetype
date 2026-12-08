/** How many sticky bars of primary actions currently show at the bottom of the page. */
export const useBottomBarCount = () =>
  useState(STATE_KEY_BOTTOM_BAR_COUNT, () => 0)

/** Counts the caller's bottom bar while it shows, so that floating cards like the install prompt keep clear of its actions. */
export const useBottomBar = (isShown: MaybeRefOrGetter<boolean>) => {
  const bottomBarCount = useBottomBarCount()

  // a count instead of a flag, as the leaving and the entering page overlap during a page transition
  let isCounted = false
  const countSet = (isToCount: boolean) => {
    if (isToCount === isCounted) return

    isCounted = isToCount
    bottomBarCount.value += isToCount ? 1 : -1
  }

  // only once mounted, as the state would otherwise leak from the server render into the payload
  let isMounted = false
  onMounted(() => {
    isMounted = true
    countSet(toValue(isShown))
  })
  watch(
    () => toValue(isShown),
    (value) => {
      if (isMounted) countSet(value)
    },
  )
  onBeforeUnmount(() => countSet(false))
}
