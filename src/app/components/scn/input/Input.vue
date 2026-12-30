<script setup lang="ts" generic="T extends string | number">
import type { HTMLAttributes } from 'vue'
import { cn } from '@/utils/shadcn'
import { useFieldControlDescribedBy } from '@/components/scn/field'
import { useVModel } from '@vueuse/core'

defineOptions({ inheritAttrs: false })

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

const describedBy = useFieldControlDescribedBy()
</script>

<template>
  <!-- the label stands inside the box above the value -->
  <input
    v-bind="$attrs"
    v-model="modelValue"
    :aria-describedby="describedBy($attrs['aria-describedby'])"
    :class="
      cn(
        'flex h-13 w-full min-w-0 rounded-inner bg-surface-raised px-4 text-headline text-fg-1 outline-none selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-body file:text-fg-1 placeholder:text-fg-3 focus-visible:ring-2 focus-visible:ring-fg-1 focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-40',
        'field-control-labelled:h-16 field-control-labelled:pt-8 field-control-labelled:pb-3',
        props.class,
      )
    "
    data-slot="input"
  />
</template>
