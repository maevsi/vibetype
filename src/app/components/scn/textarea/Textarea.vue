<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from '@/utils/shadcn'
import { useFieldControlDescribedBy } from '@/components/scn/field'
import { useVModel } from '@vueuse/core'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  class?: HTMLAttributes['class']
  defaultValue?: string | number
  modelValue?: string | number
}>()

const emits = defineEmits<{
  (e: 'update:modelValue', payload: string | number): void
}>()

const modelValue = useVModel(props, 'modelValue', emits, {
  passive: true,
  defaultValue: props.defaultValue,
})

const describedBy = useFieldControlDescribedBy()
</script>

<template>
  <!-- the label stands inside the box above the text -->
  <textarea
    v-bind="$attrs"
    v-model="modelValue"
    :aria-describedby="describedBy($attrs['aria-describedby'])"
    :class="
      cn(
        'flex field-sizing-content min-h-32 w-full rounded-inner bg-surface-raised px-4 py-3 text-body text-fg-1 outline-none placeholder:text-fg-3 focus-visible:ring-2 focus-visible:ring-fg-1 focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-40',
        'field-control-labelled:pt-8',
        props.class,
      )
    "
    data-slot="textarea"
  />
</template>
