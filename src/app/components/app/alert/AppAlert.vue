<template>
  <!-- a gray box with one sign, as color alone would carry the meaning: only an error's sign is red -->
  <div
    :class="
      cn(
        'flex items-start gap-3 overflow-x-hidden rounded-card bg-surface-raised px-4 py-3 text-body-small text-fg-1',
        classProps,
      )
    "
    data-slot="alert"
    :data-variant="variant"
    :role="variant === 'error' ? 'alert' : undefined"
  >
    <IHeroiconsExclamationCircle
      v-if="variant === 'error'"
      aria-hidden="true"
      class="size-6 shrink-0 text-error"
    />
    <IHeroiconsCheckCircle
      v-else-if="variant === 'success'"
      aria-hidden="true"
      class="size-6 shrink-0"
    />
    <IHeroiconsExclamationTriangle
      v-else-if="variant === 'warning'"
      aria-hidden="true"
      class="size-6 shrink-0"
    />
    <IHeroiconsInformationCircle
      v-else
      aria-hidden="true"
      class="size-6 shrink-0"
    />
    <div class="min-w-0 flex-1 self-center">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { cn } from '@/utils/shadcn'

export type AppAlertVariant = 'error' | 'info' | 'success' | 'warning'

const { class: classProps = undefined, variant = 'info' } = defineProps<{
  class?: HTMLAttributes['class']
  variant?: AppAlertVariant
}>()
</script>
