<script setup lang="ts" generic="T extends string | number">
import type { HTMLAttributes } from 'vue'
import { cn } from '@/utils/shadcn'
import { useVModel } from '@vueuse/core'

const props = defineProps<{
  class?: HTMLAttributes['class']
  defaultValue?: T
  modelValue?: T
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
  <textarea
    v-model="modelValue"
    :class="
      cn(
        'flex field-sizing-content min-h-28 w-full rounded-medium bg-surface-raised px-6 py-4 text-body text-fg-1 ring-1 ring-line outline-none ring-inset placeholder:text-fg-3 focus-visible:ring-2 focus-visible:ring-action-primary focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-40 aria-invalid:ring-2 aria-invalid:ring-error aria-invalid:ring-inset',
        props.class,
      )
    "
    data-slot="textarea"
  />
</template>
