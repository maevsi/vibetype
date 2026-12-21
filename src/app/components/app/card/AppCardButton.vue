<template>
  <!-- a tile: gray, icon on top, then the title and a gray value -->
  <AppCard
    :class="
      cn(
        'relative isolate flex flex-col items-start gap-3 rounded-inner p-4 text-start text-fg-1 hover:bg-surface-raised-hover has-focus-visible:focus-ring',
        classProps,
      )
    "
    data-slot="card-button"
  >
    <div class="flex [&>svg]:size-10">
      <slot />
    </div>
    <div class="flex max-w-full flex-col gap-0.5">
      <!-- the overlay stretches the link over the whole card, so the card is clickable while its text stays a single link -->
      <AppButton
        :aria-label="title"
        class="text-start focus-visible:ring-0"
        :disabled
        :is-external
        size="none"
        :to
        variant="ghost"
      >
        <span class="absolute inset-0 z-10" />
        <span class="text-headline">
          {{ title }}
        </span>
      </AppButton>
      <span
        v-if="description"
        class="line-clamp-3 text-body-small text-balance text-fg-2"
      >
        {{ description }}
      </span>
    </div>
    <div
      v-if="$slots.suffix || to"
      class="absolute top-4 right-4 text-fg-3 [&_svg]:size-4"
    >
      <slot v-if="$slots.suffix" name="suffix" />
      <AppIconArrowForward v-else />
    </div>
  </AppCard>
</template>

<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import type {
  RouteLocationAsPathGeneric,
  RouteLocationAsRelativeGeneric,
} from 'vue-router'

import { cn } from '@/utils/shadcn'

const {
  class: classProps = undefined,
  description = undefined,
  disabled,
  isExternal,
  to = undefined,
} = defineProps<{
  class?: HTMLAttributes['class']
  description?: string
  disabled?: boolean
  isExternal?: boolean
  title: string
  // an optional prop typed with all routes exceeds the union size Vue's prop types can represent (https://github.com/vuejs/core/issues/10514), so links take untyped route locations until that is fixed
  to?: string | RouteLocationAsPathGeneric | RouteLocationAsRelativeGeneric
}>()

defineSlots<{
  default?: () => unknown
  suffix?: () => unknown
}>()
</script>
