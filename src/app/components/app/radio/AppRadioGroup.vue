<template>
  <div :class="cn('flex flex-col gap-2', props.class)">
    <span
      v-if="$slots.legend"
      :id="templateIdLegend"
      class="text-body text-fg-1"
    >
      <slot name="legend" />
    </span>
    <RadioGroup
      v-bind="{ ...forwarded, ...$attrs }"
      :aria-labelledby="$slots.legend ? templateIdLegend : undefined"
      class="group/selection gap-2 data-[variant=card]:gap-3 data-[variant=tile]:grid data-[variant=tile]:grid-cols-3 data-[variant=tile]:gap-3"
      :data-variant="variant"
    >
      <slot>
        <AppRadioGroupItem
          v-for="item in items"
          :key="item.value"
          :disabled="item.disabled"
          :value="item.value"
        >
          {{ item.label }}
          <template v-if="item.description" #description>
            {{ item.description }}
          </template>
        </AppRadioGroupItem>
      </slot>
    </RadioGroup>
  </div>
</template>

<script setup lang="ts" generic="T extends AcceptableValue">
import { useForwardPropsEmits } from 'reka-ui'
import type {
  AcceptableValue,
  RadioGroupRootEmits,
  RadioGroupRootProps,
} from 'reka-ui'
import type { EmitFn, HTMLAttributes } from 'vue'

import type { SelectionItem, SelectionVariant } from '~/types/selection'
import { cn } from '@/utils/shadcn'

defineOptions({ inheritAttrs: false })

const props = defineProps<
  {
    items?: SelectionItem[]
    modelValue?: T
    variant?: SelectionVariant
  } & Omit<RadioGroupRootProps, 'modelValue'> & {
      class?: HTMLAttributes['class']
    }
>()
const emit = defineEmits<{ 'update:modelValue': [payload: T] }>()

const templateIdLegend = useId()

const delegatedProps = computed(() => {
  const { class: _, items: _items, variant: _variant, ...delegated } = props

  return delegated
})

// reka-ui's RadioGroupRoot is not generic, so its AcceptableValue payload is asserted to be T
const forwarded = useForwardPropsEmits(
  delegatedProps,
  emit as EmitFn<RadioGroupRootEmits>,
)
</script>
