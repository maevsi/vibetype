<template>
  <AppIcon v-slot="attributes">
    <!-- one object, as a separate `:class` would be appended to the class in `attributes` -->
    <slot
      v-bind="{
        ...attributes,
        class: cn(attributes.class, 'size-16', classProps),
      }"
    />
  </AppIcon>
</template>

<script setup lang="ts">
import type { HtmlHTMLAttributes } from 'vue'

import { cn } from '@/utils/shadcn'

const { class: classProps = undefined } = defineProps<{
  class?: HtmlHTMLAttributes['class']
}>()
</script>
