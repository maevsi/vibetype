<template>
  <span
    :class="
      cn(
        'flex size-full flex-col gap-2 p-2',
        isDark ? 'bg-[#121312]' : 'bg-white',
        props.class,
      )
    "
  >
    <span
      :class="
        cn('h-2 w-2/3 rounded-full', isDark ? 'bg-[#2e302e]' : 'bg-[#dbdcdb]')
      "
    />
    <span
      :class="
        cn('h-2 w-1/2 rounded-full', isDark ? 'bg-[#2e302e]' : 'bg-[#dbdcdb]')
      "
    />
    <span
      :class="
        cn('h-1/4 rounded-small', isDark ? 'bg-[#1f211f]' : 'bg-[#eff0ef]')
      "
    />
    <span
      :class="
        cn('h-1/4 rounded-small', isDark ? 'bg-[#1f211f]' : 'bg-[#eff0ef]')
      "
    />
    <span
      :class="
        cn(
          'mt-auto h-2 w-full rounded-full',
          isDark ? 'bg-[#35de51]' : 'bg-[#15852a]',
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
