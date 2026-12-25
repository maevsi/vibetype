<template>
  <Drawer v-model:open="isOpen" :direction no-body-styles>
    <DrawerContent class="gap-4" :class="classProps" :to="layer">
      <DrawerHeader class="px-3 pt-4 pb-0">
        <DrawerTitle>
          <span class="text-heading-medium text-balance">
            <slot name="title" />
          </span>
        </DrawerTitle>
        <DrawerDescription class="sr-only">
          <slot name="description" />
        </DrawerDescription>
      </DrawerHeader>
      <div class="flex min-h-0 flex-1 flex-col overflow-y-auto px-3">
        <slot />
      </div>
      <DrawerFooter v-if="$slots.footer" class="gap-2 p-2">
        <slot name="footer" />
      </DrawerFooter>
    </DrawerContent>
  </Drawer>
</template>

<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import type { DrawerDirection } from 'vaul-vue'

const {
  class: classProps = undefined,
  direction = undefined,
  isWithoutHistoryEntry = false,
} = defineProps<{
  class?: HTMLAttributes['class']
  direction?: DrawerDirection
  // a drawer opened by a pending navigation must not touch history, as removing its entry on close navigates back and cancels the navigation it confirms
  isWithoutHistoryEntry?: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const isOpen = defineModel<boolean>({ default: false })

provide(drawerLinkReplaceKey, !isWithoutHistoryEntry)

// stacking
// drawers share one z-index, so the drawer opened last moves its own portal target to the end of the body to show on top
const layer = shallowRef<HTMLElement>()
onMounted(() => {
  layer.value = document.createElement('div')
  document.body.append(layer.value)
})
onUnmounted(() => {
  layer.value?.remove()
})

// unsaved changes
// closing unmounts the content, so forms inside register their unsaved changes here to be asked about first
const dirtyStates = new Set<MaybeRefOrGetter<boolean>>()
provide(leaveConfirmationDrawerKey, (isDirty) => {
  dirtyStates.add(isDirty)
  onScopeDispose(() => dirtyStates.delete(isDirty))
})
let isCloseConfirmed = false
let isReopening = false

// history
// an open drawer owns one history entry, so a back navigation closes it instead of leaving the page behind it
const id = useId()
// a link that replaces the entry keeps its state, as the router merges into it, so only the url tells that the entry is the page's again
let entryHref: string | undefined
const onPopState = () => {
  if (history.state?.drawer === id) return

  isOpen.value = false
}
const historyEntryAdd = () => {
  historyQueue = historyQueue.then(() => {
    history.pushState({ ...history.state, drawer: id }, '')
    entryHref = location.href
    window.addEventListener('popstate', onPopState)
  })
}
// resolves once the entry is gone, as the back navigation removing it would cancel a navigation that `close` listeners start before
const historyEntryRemove = () => {
  historyQueue = historyQueue.then(() => {
    window.removeEventListener('popstate', onPopState)

    // only while the entry is still current, as a navigation away from the page must not be undone
    if (history.state?.drawer !== id || location.href !== entryHref) return

    return new Promise<void>((resolve) => {
      window.addEventListener('popstate', () => resolve(), { once: true })
      history.back()
    })
  })

  return historyQueue
}

// lifecycle
watch(isOpen, async (newValue) => {
  if (isReopening) {
    isReopening = false
    return
  }

  if (newValue) {
    if (layer.value) document.body.append(layer.value)

    isCloseConfirmed = false
  } else if (
    !isCloseConfirmed &&
    [...dirtyStates].some((isDirty) => toValue(isDirty))
  ) {
    isReopening = true
    isOpen.value = true

    if (await confirmLeave()) {
      isCloseConfirmed = true
      isOpen.value = false
    } else if (!isWithoutHistoryEntry && history.state?.drawer !== id) {
      // a back navigation already removed the entry that the open drawer owns
      historyEntryAdd()
    }

    return
  }

  if (isWithoutHistoryEntry) {
    if (!newValue) emit('close')
    return
  }

  if (newValue) {
    historyEntryAdd()
  } else {
    await historyEntryRemove()
    emit('close')
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('popstate', onPopState)

  if (!isOpen.value) return

  // the watcher above stops with the component, so a drawer unmounted while open, like one behind a `v-if` on the data it deletes, would leave its `v-model` open and its history entry behind
  isOpen.value = false

  if (!isWithoutHistoryEntry) historyEntryRemove()
})
</script>

<script lang="ts">
// shared by all drawers, as closing stacked drawers at once must remove their entries one after another, each seeing the entry the one above left current
let historyQueue = Promise.resolve()
</script>
