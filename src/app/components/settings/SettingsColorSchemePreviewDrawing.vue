<template>
  <span
    :class="
      cn(
        'flex size-full flex-col gap-2 p-2',
        isDark ? 'bg-[#000]' : 'bg-white',
        props.class,
      )
    "
  >
    <span
      :class="
        cn('h-2 w-2/3 rounded-full', isDark ? 'bg-[#333533]' : 'bg-[#e3e4e3]')
      "
    />
    <span
      :class="
        cn('h-2 w-1/2 rounded-full', isDark ? 'bg-[#333533]' : 'bg-[#e3e4e3]')
      "
    />
    <span
      :class="
        cn('h-1/4 rounded-small', isDark ? 'bg-[#191a19]' : 'bg-[#eff0ef]')
      "
    />
    <span
      :class="
        cn('h-1/4 rounded-small', isDark ? 'bg-[#191a19]' : 'bg-[#eff0ef]')
      "
    />
    <span
      :class="
        cn(
          'mt-auto h-2 w-full rounded-full',
          isDark ? 'bg-[#158428]' : 'bg-[#15852a]',
        )
      "
    />
  </span>
</template>

<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { cn } from '@/utils/shadcn'

const props = defineProps<{
  class?: HTMLAttributes['class']
  isDark?: boolean
}>()
</script>
