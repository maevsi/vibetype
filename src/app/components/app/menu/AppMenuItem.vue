<template>
  <AppButton
    :aria-label="ariaLabel || title"
    :class="
      cn(
        'flex min-h-12 w-full items-center gap-4 rounded-medium p-2 text-start hover:bg-surface-raised/50',
        classProps,
      )
    "
    data-slot="menu-item"
    size="none"
    :to
    :variant="variant === 'critical' ? 'tertiary-critical' : 'ghost'"
  >
    <!-- the icon keeps the default foreground, as the dark error color reaches only 4.23:1 on the raised surface -->
    <span
      :class="
        cn(
          'flex size-10 shrink-0 items-center justify-center rounded-medium bg-surface-raised [&>svg]:size-5',
          tone ? toneClasses[tone] : 'text-fg-1',
        )
      "
    >
      <slot />
    </span>
    <span class="flex min-w-0 flex-1 flex-col">
      <span class="text-body">{{ title }}</span>
      <span v-if="description" class="text-body-small text-fg-2">
        {{ description }}
      </span>
    </span>
    <!-- accessibility checks join text nodes without spaces, so without one the title and the suffix read as a single word that the accessible name does not contain -->
    <template v-if="$slots.suffix">{{ ' ' }}<slot name="suffix" /></template>
    <AppIconChevronRight v-else-if="to" class="size-5 shrink-0 text-fg-2" />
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
  tone = undefined,
  variant = 'default',
} = defineProps<{
  // a suffix with text has to be part of the accessible name, which is the title otherwise
  ariaLabel?: string
  class?: HTMLAttributes['class']
  description?: string
  title: string
  // an optional prop typed with all routes exceeds the union size Vue's prop types can represent (https://github.com/vuejs/core/issues/10514), so links take untyped route locations until that is fixed
  to?: string | RouteLocationAsPathGeneric | RouteLocationAsRelativeGeneric
  tone?: 'danger' | 'info' | 'success' | 'warning'
  variant?: 'critical' | 'default'
}>()

const toneClasses = {
  danger: 'text-error',
  info: 'text-info',
  success: 'text-link',
  warning: 'text-warning',
} as const

defineSlots<{
  default?: () => unknown
  suffix?: () => unknown
}>()
</script>
