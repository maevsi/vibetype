<template>
  <FieldLabel :class="cn('items-baseline', classProps)">
    <slot />
    <span
      v-if="isOptional"
      class="text-body-small font-medium text-fg-2"
      data-slot="field-label-optional"
    >
      {{ t('globalOptional') }}
    </span>
  </FieldLabel>
</template>

<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { cn } from '@/utils/shadcn'

const { class: classProps = undefined, isOptional } = defineProps<{
  class?: HTMLAttributes['class']
  isOptional?: boolean
}>()

const { t } = useI18n()
</script>
