<template>
  <!-- the menu's pages have no back button, as the menu leads away from them, so their title stands in the bar's row beside the round buttons -->
  <div
    v-if="isMenuRoute"
    class="flex h-14 w-full max-w-2xl items-center gap-2 self-center pr-4 pl-5 empty:hidden"
    data-slot="top-bar"
  >
    <!-- a logo keeps its width, as truncating it would cut it off instead of shortening a text -->
    <h1
      v-if="$slots.default"
      class="m-0 min-w-0 flex-1 truncate text-heading-large has-[[data-slot=logo]]:min-w-fit"
      :class="{ 'sr-only': titleHidden }"
    >
      <slot />
    </h1>
    <slot name="actions" />
  </div>
  <!-- without a box, so the bar stays sticky to the page instead of to this wrapper -->
  <div v-else class="contents" data-slot="top-bar">
    <div
      class="sticky top-0 z-10 bg-surface transition-shadow duration-200"
      :class="{ 'shadow-[0_1px_0_var(--border)]': isScrolled }"
    >
      <div class="mx-auto flex h-14 w-full max-w-2xl items-center gap-2 px-4">
        <slot name="back">
          <ButtonIconBackRoute />
        </slot>
        <div class="flex-1" />
        <slot name="actions" />
      </div>
    </div>
    <!-- the title stands big under the bar, not in it -->
    <AppPageTitle
      v-if="$slots.default"
      :class="titleHidden ? 'sr-only' : 'mx-auto w-full max-w-2xl px-5 pt-5'"
    >
      <slot />
      <template v-if="$slots.description" #description>
        <slot name="description" />
      </template>
    </AppPageTitle>
  </div>
</template>

<script setup lang="ts">
import { useWindowScroll } from '@vueuse/core'

const { titleHidden } = defineProps<{
  // visually only: the title stays the page's name for screen readers and the heading `focusHeading` moves focus to
  titleHidden?: boolean
}>()

const isMenuRoute = useIsMenuRoute()
const { y } = useWindowScroll()

// computations
// a line under the bar only once content scrolls beneath it
const isScrolled = computed(() => y.value > 0)
</script>
