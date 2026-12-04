<template>
  <!-- the menu's pages have no back button, as the menu leads away from them -->
  <div
    v-if="isMenuRoute"
    class="flex w-full max-w-2xl items-center gap-3 self-center px-4 pt-6 empty:hidden"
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
  <div v-else class="sticky top-0 z-10 bg-glass backdrop-blur-xl">
    <div
      class="mx-auto flex h-16 w-full max-w-2xl items-center gap-3 px-4 py-2"
      data-slot="top-bar"
    >
      <div class="flex size-12 items-center justify-center">
        <slot name="back">
          <ButtonIconBackRoute />
        </slot>
      </div>
      <h1
        v-if="$slots.default"
        class="m-0 min-w-0 flex-1 truncate text-center text-title3"
        :class="{ 'sr-only': titleHidden }"
      >
        <slot />
      </h1>
      <div v-if="!$slots.default || titleHidden" class="flex-1" />
      <div class="flex h-12 min-w-12 items-center justify-center">
        <slot name="actions" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { titleHidden } = defineProps<{
  // visually only: the title stays the page's name for screen readers and the heading `focusHeading` moves focus to
  titleHidden?: boolean
}>()

const isMenuRoute = useIsMenuRoute()
</script>
