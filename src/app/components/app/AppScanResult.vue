<template>
  <section
    :class="
      cn(
        'group/scan-result flex flex-col gap-6 rounded-sheet bg-surface-sheet px-6 pt-8 pb-6 text-fg-1',
        classProps,
      )
    "
    data-slot="scan-result"
    :data-variant="variant"
  >
    <!-- at the door a filled disc may carry the result's color, the one exception to red only as words -->
    <div class="flex items-center gap-4" role="status">
      <span
        aria-hidden="true"
        class="flex size-14 shrink-0 items-center justify-center rounded-full group-data-[variant=error]/scan-result:bg-error group-data-[variant=error]/scan-result:text-surface-sheet group-data-[variant=going]/scan-result:bg-status-going group-data-[variant=going]/scan-result:text-on-status-going group-data-[variant=pending]/scan-result:bg-status-pending group-data-[variant=pending]/scan-result:text-on-status-pending"
      >
        <IHeroiconsExclamationCircle
          v-if="variant === 'error'"
          class="size-7"
        />
        <IHeroiconsClock v-else-if="variant === 'pending'" class="size-7" />
        <IHeroiconsCheck v-else class="size-7" />
      </span>
      <div class="flex min-w-0 flex-col">
        <p
          class="m-0 text-body-small font-semibold text-fg-2 group-data-[variant=error]/scan-result:text-error"
        >
          {{ status }}
        </p>
        <h1 class="m-0 text-heading-large text-balance break-words">
          {{ title }}
        </h1>
        <p class="m-0 text-body text-fg-2">{{ description }}</p>
      </div>
    </div>
    <slot />
  </section>
</template>

<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { cn } from '@/utils/shadcn'

export type AppScanResultVariant = 'error' | 'going' | 'pending'

const {
  class: classProps = undefined,
  description,
  status,
  title,
  variant,
} = defineProps<{
  class?: HTMLAttributes['class']
  description: string
  status: string
  title: string
  variant: AppScanResultVariant
}>()
</script>
