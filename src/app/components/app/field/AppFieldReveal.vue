<template>
  <slot v-if="isFilled || isAdded" :remove />
  <AppButton
    v-else
    :id="templateIdAdd"
    :aria-label="label"
    :class="cn('self-start', classProps)"
    data-slot="field-reveal"
    size="none"
    variant="tertiary"
    @click="add"
  >
    {{ label }}
    <template #prefix>
      <AppIconPlus aria-hidden="true" />
    </template>
  </AppButton>
</template>

<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { cn } from '@/utils/shadcn'

const {
  class: classProps = undefined,
  focusId,
  isFilled,
  label,
} = defineProps<{
  class?: HTMLAttributes['class']
  focusId: string
  isFilled: boolean
  label: string
}>()

const emit = defineEmits<{
  add: []
  remove: []
}>()

defineSlots<{
  default: (props: { remove: () => Promise<void> }) => unknown
}>()

// data
const isAdded = ref(false)
const templateIdAdd = useId()

// methods
// the button and the field swap places, so focus moves to whichever replaced
// the control that was clicked instead of being lost
const add = async () => {
  isAdded.value = true
  emit('add')
  await nextTick()
  document.getElementById(focusId)?.focus()
}
const remove = async () => {
  isAdded.value = false
  emit('remove')
  await nextTick()
  document.getElementById(templateIdAdd)?.focus()
}
</script>
