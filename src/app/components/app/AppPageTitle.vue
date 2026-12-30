<template>
  <div :class="cn('flex flex-col gap-1', classProps)" data-slot="page-title">
    <component
      :is="as"
      :id
      class="m-0 text-heading-large text-balance text-fg-1"
    >
      <slot />
    </component>
    <p v-if="$slots.description" class="text-body text-pretty text-fg-2">
      <slot name="description" />
    </p>
  </div>
</template>

<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { cn } from '@/utils/shadcn'

const {
  as = 'h1',
  class: classProps = undefined,
  id = undefined,
} = defineProps<{
  // each page has one h1, so a title that stands in for it on a page's step is an h2
  as?: 'h1' | 'h2'
  class?: HTMLAttributes['class']
  // on the heading, for the `aria-labelledby` of what it names
  id?: string
}>()
</script>
