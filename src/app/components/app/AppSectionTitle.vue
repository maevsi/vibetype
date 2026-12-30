<template>
  <!-- text without a box stands further in than the boxes, so the title is indented against the page's content -->
  <div
    :class="
      cn(
        'flex items-baseline justify-between gap-3 px-1 has-[>button]:items-center',
        classProps,
      )
    "
    data-slot="section-title"
  >
    <h2 :id class="m-0 text-heading-medium text-balance text-fg-1">
      <slot />
    </h2>
    <slot name="action" />
  </div>
</template>

<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { cn } from '@/utils/shadcn'

const { class: classProps = undefined, id = undefined } = defineProps<{
  class?: HTMLAttributes['class']
  // on the heading, for the `aria-labelledby` of the section it names
  id?: string
}>()
</script>
