<template>
  <!-- stays open while a field inside is invalid, so that its error is never hidden -->
  <Collapsible
    :class="cn('flex flex-col gap-4', classProps)"
    data-slot="field-more"
    :open="isOpen || isForcedOpen"
    @update:open="isOpen = $event"
  >
    <CollapsibleTrigger as-child>
      <button
        class="flex min-h-13 w-full items-center justify-between gap-4 border-t border-line pt-3 text-start"
        type="button"
      >
        <span class="flex min-w-0 flex-col">
          <span class="text-body">{{ t('globalMoreOptions') }}</span>
          <span v-if="$slots.summary" class="text-body-small text-fg-2">
            <slot name="summary" />
          </span>
        </span>
        <AppIconChevronDown
          aria-hidden="true"
          :class="
            cn(
              'shrink-0 motion-safe:transition-transform',
              (isOpen || isForcedOpen) && 'rotate-180',
            )
          "
        />
      </button>
    </CollapsibleTrigger>
    <CollapsibleContent class="flex flex-col gap-4">
      <slot />
    </CollapsibleContent>
  </Collapsible>
</template>

<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { cn } from '@/utils/shadcn'

const { class: classProps = undefined, isForcedOpen } = defineProps<{
  class?: HTMLAttributes['class']
  isForcedOpen?: boolean
}>()

defineSlots<{
  default: () => unknown
  summary?: () => unknown
}>()

const { t } = useI18n()

// data
const isOpen = ref(false)
</script>
