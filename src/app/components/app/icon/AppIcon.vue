<template>
  <slot
    v-bind="$attrs"
    :class="
      cn(
        'size-6 transition duration-200 ease-out motion-safe:group-active/button:scale-90',
        classProps,
      )
    "
    role="graphics-symbol img"
    :title
  />
</template>

<script setup lang="ts">
import type { HtmlHTMLAttributes } from 'vue'

import { cn } from '@/utils/shadcn'

// a slot root cannot inherit attributes, so `aria-hidden` and the like would
// be dropped without passing them on to the icon explicitly
defineOptions({ inheritAttrs: false })

const { class: classProps = undefined, title = undefined } = defineProps<
  {
    class?: HtmlHTMLAttributes['class']
  } & { title?: string }
>()
</script>
