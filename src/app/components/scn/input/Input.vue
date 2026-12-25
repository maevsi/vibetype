<script setup lang="ts" generic="T extends string | number">
import type { HTMLAttributes } from 'vue'
import { cn } from '@/utils/shadcn'
import { useVModel } from '@vueuse/core'

const props = defineProps<{
  defaultValue?: T
  modelValue?: T
  class?: HTMLAttributes['class']
}>()

const emits = defineEmits<{
  (e: 'update:modelValue', payload: T): void
}>()

const modelValue = useVModel(props as { modelValue?: T }, 'modelValue', emits, {
  passive: true,
  defaultValue: props.defaultValue,
})
</script>

<template>
  <input
    v-model="modelValue"
    :class="
      cn(
        'flex h-13 w-full min-w-0 rounded-medium bg-surface-raised px-6 text-body text-fg-1 ring-1 ring-line outline-none ring-inset selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-body file:text-fg-1 placeholder:text-fg-3 focus-visible:ring-2 focus-visible:ring-action-primary focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-40 aria-invalid:ring-2 aria-invalid:ring-error aria-invalid:ring-inset',
        props.class,
      )
    "
    data-slot="input"
  />
</template>
