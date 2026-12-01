<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { reactiveOmit } from '@vueuse/core'
import { TimeFieldRoot, useForwardPropsEmits } from 'reka-ui'
import type { TimeFieldRootEmits, TimeFieldRootProps } from 'reka-ui'
import { cn } from '@/utils/shadcn'

const props = defineProps<
  TimeFieldRootProps & { class?: HTMLAttributes['class'] }
>()
const emits = defineEmits<TimeFieldRootEmits>()

const delegatedProps = reactiveOmit(props, 'class')
const forwarded = useForwardPropsEmits(delegatedProps, emits)
</script>

<template>
  <TimeFieldRoot
    v-slot="{ segments }"
    :class="
      cn(
        'sticky bottom-0 z-1 flex h-13 w-full shrink-0 items-center gap-1 rounded-medium bg-surface-raised px-6 text-body text-fg-1 ring-1 ring-line outline-none ring-inset',
        'focus-within:ring-2 focus-within:ring-action-primary focus-within:ring-inset',
        'data-[invalid]:ring-2 data-[invalid]:ring-error data-[invalid]:ring-inset',
        props.class,
      )
    "
    data-slot="time-field"
    v-bind="forwarded"
  >
    <AppTimeFieldSegment
      v-for="segment in segments"
      :key="segment.part"
      :part="segment.part"
      :value="segment.value"
    />
  </TimeFieldRoot>
</template>
