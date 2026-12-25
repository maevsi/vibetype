<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { useId } from 'vue'
import { cn } from '@/utils/shadcn'
import { useFieldDescribedBy } from '.'

const props = defineProps<{
  class?: HTMLAttributes['class']
}>()

const id = useId()
useFieldDescribedBy(id)
</script>

<template>
  <p
    :id
    :class="
      cn(
        'text-body-small text-fg-2 group-has-[[data-orientation=horizontal]]/field:text-balance in-data-[slot=field]:px-1',
        'last:mt-0 nth-last-2:-mt-1 [[data-variant=legend]+&]:-mt-1.5',
        '[&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary',
        props.class,
      )
    "
    data-slot="field-description"
  >
    <slot />
  </p>
</template>
