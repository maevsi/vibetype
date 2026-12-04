<template>
  <RadioGroupItemRoot
    v-bind="forwarded"
    :class="
      cn(
        'group/tile flex min-w-0 cursor-pointer flex-col items-center gap-2 rounded-medium outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-primary has-disabled:cursor-not-allowed has-disabled:opacity-40',
        props.class,
      )
    "
    data-slot="radio-tile"
  >
    <span
      class="relative block aspect-9/15 w-full overflow-hidden rounded-medium"
    >
      <slot name="picture" />
      <span
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 rounded-medium border border-line group-data-[state=checked]/tile:border-3 group-data-[state=checked]/tile:border-action-primary"
      />
    </span>
    <span class="text-body text-fg-1">
      <slot />
    </span>
  </RadioGroupItemRoot>
</template>

<script setup lang="ts">
// the auto-imported `RadioGroupItem` is the shadcn-vue one, which renders only its indicator and drops the picture and label
import { RadioGroupItem as RadioGroupItemRoot, useForwardProps } from 'reka-ui'
import type { RadioGroupItemProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'

import { cn } from '@/utils/shadcn'

const props = defineProps<
  RadioGroupItemProps & { class?: HTMLAttributes['class'] }
>()

const delegatedProps = computed(() => {
  const { class: _, ...delegated } = props

  return delegated
})

const forwarded = useForwardProps(delegatedProps)
</script>
