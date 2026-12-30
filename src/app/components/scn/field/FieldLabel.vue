<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from '@/utils/shadcn'
import { Label } from '@/components/scn/label'

const props = defineProps<{
  class?: HTMLAttributes['class']
}>()
</script>

<template>
  <!-- inside the box: the small name at the top, red and bold while the field is wrong, and clicks pass through to the control below -->
  <Label
    :class="
      cn(
        'group/field-label peer/field-label flex w-fit gap-2 leading-snug group-data-[disabled=true]/field:opacity-50',
        'field-label-inside:pointer-events-none field-label-inside:absolute field-label-inside:top-3 field-label-inside:right-4 field-label-inside:left-4 field-label-inside:z-1 field-label-inside:block field-label-inside:w-auto field-label-inside:truncate field-label-inside:text-caption1 field-label-inside:leading-4 field-label-inside:text-fg-3 field-label-inside:transition-colors field-label-inside:duration-200',
        'field-label-inside:group-has-[[aria-invalid=true]]/field:font-bold field-label-inside:group-has-[[aria-invalid=true]]/field:text-error',
        'has-[>[data-slot=field]]:w-full has-[>[data-slot=field]]:flex-col has-[>[data-slot=field]]:rounded-md has-[>[data-slot=field]]:border [&_>[data-slot=field]]:p-4',
        'has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5 dark:has-[[data-state=checked]]:bg-primary/10',
        props.class,
      )
    "
    data-slot="field-label"
  >
    <slot />
  </Label>
</template>
