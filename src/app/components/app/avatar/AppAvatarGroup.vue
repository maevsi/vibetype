<template>
  <!-- the ring takes the color of the surface below, which callers on another surface set with `*:ring-…` -->
  <span
    :class="
      cn(
        'inline-flex shrink-0 *:ring-2 *:ring-surface [&>*+*]:-ml-0.5',
        classProps,
      )
    "
    data-slot="avatar-group"
  >
    <slot />
  </span>
</template>

<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { cn } from '@/utils/shadcn'

const { class: classProps = undefined } = defineProps<{
  class?: HTMLAttributes['class']
}>()
</script>
