<template>
  <Button
    :aria-label="label"
    :class="cn('shrink-0 self-center', classProps)"
    data-slot="field-remove"
    size="icon"
    type="button"
    variant="ghost"
  >
    <AppIconClose aria-hidden="true" />
  </Button>
</template>

<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { cn } from '@/utils/shadcn'

const { class: classProps = undefined, label } = defineProps<{
  class?: HTMLAttributes['class']
  label: string
}>()
</script>
