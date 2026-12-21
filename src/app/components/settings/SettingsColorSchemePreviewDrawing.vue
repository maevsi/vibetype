<template>
  <!-- each picture carries its own scheme, so the tokens resolve to it whatever scheme is active -->
  <span
    :class="
      cn(
        'flex size-full flex-col gap-2 bg-surface p-2',
        isDark ? 'dark' : 'light',
        props.class,
      )
    "
  >
    <span class="h-2 w-2/3 rounded-full bg-border" />
    <span class="h-2 w-1/2 rounded-full bg-border" />
    <span class="h-1/4 rounded-small bg-surface-raised" />
    <span class="h-1/4 rounded-small bg-surface-raised" />
    <span class="mt-auto h-2 w-full rounded-full bg-action-primary" />
  </span>
</template>

<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { cn } from '@/utils/shadcn'

const props = defineProps<{
  class?: HTMLAttributes['class']
  isDark?: boolean
}>()
</script>
