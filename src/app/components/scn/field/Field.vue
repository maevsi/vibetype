<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import type { FieldVariants } from '.'
import { provide, ref } from 'vue'
import { cn } from '@/utils/shadcn'
import { fieldDescribedByKey, fieldVariants } from '.'

const props = defineProps<{
  class?: HTMLAttributes['class']
  orientation?: FieldVariants['orientation']
}>()

provide(fieldDescribedByKey, ref<string[]>([]))
</script>

<template>
  <div
    :class="cn(fieldVariants({ orientation }), props.class)"
    :data-orientation="orientation"
    data-slot="field"
    role="group"
  >
    <slot />
  </div>
</template>
