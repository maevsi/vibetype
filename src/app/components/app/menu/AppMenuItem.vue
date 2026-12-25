<template>
  <!-- the line between rows starts at the title, also for a row whose feature wrapper keeps it from being a sibling of the row above -->
  <AppButton
    :aria-label="ariaLabel || title"
    :class="
      cn(
        'relative flex min-h-15 w-full items-center gap-3 rounded-none py-2 text-start text-fg-1',
        'before:absolute before:inset-x-0 before:top-0 before:hidden before:h-px before:bg-border not-first:before:block has-data-[slot=menu-item-icon]:before:left-8 [.feature-preview:not(:first-child)>&]:before:block',
        classProps,
      )
    "
    data-slot="menu-item"
    size="none"
    :to
    :variant="variant === 'critical' ? 'tertiary-critical' : 'ghost'"
  >
    <span
      v-if="$slots.default"
      class="flex size-5 shrink-0 items-center justify-center [&>svg]:size-5"
      data-slot="menu-item-icon"
    >
      <slot />
    </span>
    <span class="flex min-w-0 flex-1 flex-col">
      <span class="text-headline text-pretty">{{ title }}</span>
      <span v-if="description" class="text-body-small text-pretty text-fg-2">
        {{ description }}
      </span>
    </span>
    <!-- accessibility checks join text nodes without spaces, so without one the title and the suffix read as a single word that the accessible name does not contain -->
    <template v-if="$slots.suffix">
      {{ ' ' }}
      <span
        class="flex max-w-[56%] shrink-0 items-center gap-3 text-body-small text-fg-2 [&>span]:truncate"
      >
        <slot name="suffix" />
      </span>
    </template>
    <AppIconChevronRight v-else-if="to" class="size-4 shrink-0 text-fg-3" />
  </AppButton>
</template>

<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import type {
  RouteLocationAsPathGeneric,
  RouteLocationAsRelativeGeneric,
} from 'vue-router'

import { cn } from '@/utils/shadcn'

const {
  ariaLabel = undefined,
  class: classProps = undefined,
  description = undefined,
  to = undefined,
  variant = 'default',
} = defineProps<{
  // a suffix with text has to be part of the accessible name, which is the title otherwise
  ariaLabel?: string
  class?: HTMLAttributes['class']
  description?: string
  title: string
  // an optional prop typed with all routes exceeds the union size Vue's prop types can represent (https://github.com/vuejs/core/issues/10514), so links take untyped route locations until that is fixed
  to?: string | RouteLocationAsPathGeneric | RouteLocationAsRelativeGeneric
  // a critical row takes something away
  variant?: 'critical' | 'default'
}>()

defineSlots<{
  default?: () => unknown
  suffix?: () => unknown
}>()
</script>
