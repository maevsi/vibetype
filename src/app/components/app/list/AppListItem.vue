<template>
  <!-- the line between rows starts at the name, past the 40 wide face and the gap -->
  <li
    :class="
      cn(
        'relative flex min-h-16 items-center gap-3 before:absolute before:top-0 before:right-0 before:left-13 before:h-px before:bg-border first:before:hidden',
        classProps,
      )
    "
    data-slot="list-item"
  >
    <slot />
  </li>
</template>

<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { cn } from '@/utils/shadcn'

const { class: classProps = undefined } = defineProps<{
  class?: HTMLAttributes['class']
}>()
</script>
