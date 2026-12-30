<template>
  <AppLink
    v-bind="delegatedProps"
    class="group min-w-0 text-fg-2 transition-colors duration-180 ease-vt-out hover:text-fg-1 aria-[current=page]:bg-surface-on-glass aria-[current=page]:text-fg-1 max-lg:flex-1 max-lg:rounded-tab lg:rounded-medium lg:text-fg-1"
    :is-colored="false"
  >
    <div
      class="flex h-14 flex-col items-center justify-center gap-0.5 lg:h-auto lg:flex-row lg:justify-start lg:gap-2 lg:px-4 lg:py-3"
    >
      <div class="shrink-0 group-aria-[current=page]:text-nav-current">
        <slot />
      </div>
      <span
        class="max-w-full truncate text-caption1 group-aria-[current=page]:font-bold lg:text-body"
      >
        {{ title }}
      </span>
    </div>
  </AppLink>
</template>

<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

const { title, to } = defineProps<{
  title: string
  to: RouteLocationRaw
}>()

const delegatedProps = computed(() => ({
  to,
}))
</script>
