<template>
  <!-- red is only ever words, so a critical action is a gray button with red words -->
  <component
    :is="to ? AppLink : 'button'"
    v-bind="to ? linkAttributes : buttonAttributes"
    :aria-busy="isLoading || undefined"
    :aria-label
    :class="
      cn(
        // a group, so icons can animate what they do while their button is hovered or pressed, which then replaces the background's hover change
        'group/button inline-flex items-center gap-2 overflow-hidden rounded-small disabled:opacity-45 aria-busy:cursor-progress aria-disabled:opacity-45',
        'data-[size=large]:h-13 data-[size=large]:justify-center data-[size=large]:gap-2 data-[size=large]:rounded-inner data-[size=large]:px-5 data-[size=large]:text-button data-[size=large]:transition-transform data-[size=large]:duration-100 data-[size=large]:ease-vt-out data-[size=large]:active:scale-[0.97]',
        'data-[size=small]:h-11 data-[size=small]:justify-center data-[size=small]:gap-2 data-[size=small]:rounded-inner data-[size=small]:px-4 data-[size=small]:text-button data-[size=small]:transition-transform data-[size=small]:duration-100 data-[size=small]:ease-vt-out data-[size=small]:active:scale-[0.97]',
        'data-[size=icon]:size-11 data-[size=icon]:justify-center data-[size=icon]:rounded-full data-[size=icon]:transition-transform data-[size=icon]:duration-100 data-[size=icon]:ease-vt-out data-[size=icon]:active:scale-[0.97]',
        'data-[variant=primary]:bg-action-primary data-[variant=primary]:text-on-action-primary data-[variant=primary]:hover:bg-action-primary-hover',
        'data-[variant=primary-critical]:bg-surface-raised data-[variant=primary-critical]:text-error data-[variant=primary-critical]:hover:bg-surface-raised-hover',
        'data-[variant=secondary]:bg-surface-raised data-[variant=secondary]:text-fg-1 data-[variant=secondary]:not-has-[[data-motion]]:hover:bg-surface-raised-hover',
        'data-[variant=secondary-critical]:bg-surface-raised data-[variant=secondary-critical]:text-error data-[variant=secondary-critical]:not-has-[[data-motion]]:hover:bg-surface-raised-hover',
        'data-[variant=ghost]:transition-colors data-[variant=ghost]:hover:text-fg-1',
        'data-[variant=tertiary]:text-link data-[variant=tertiary]:hover:text-link-hover',
        'data-[variant=tertiary-critical]:text-error',
        classProps,
      )
    "
    :data-size="size"
    data-slot="button"
    :data-variant="variant"
    :title="ariaLabel"
  >
    <template v-if="isLoading">
      <AppSpinner aria-hidden="true" />
      <!-- an empty slot still counts, so icon-only buttons can pass one to show the spinner alone -->
      <slot v-if="$slots.loading" name="loading" />
      <template v-else>{{ t('globalLoading') }}</template>
    </template>
    <template v-else>
      <slot name="prefix" />
      <slot />
      <slot name="suffix" />
    </template>
  </component>
</template>

<script setup lang="ts">
import type { ButtonHTMLAttributes, HTMLAttributes } from 'vue'
import type {
  RouteLocationAsPathGeneric,
  RouteLocationAsRelativeGeneric,
} from 'vue-router'

import { AppLink } from '#components'
import { cn } from '@/utils/shadcn'

export type AppButtonSize = 'icon' | 'large' | 'none' | 'small'
export type AppButtonVariant =
  | 'ghost'
  | 'primary'
  | 'primary-critical'
  | 'secondary'
  | 'secondary-critical'
  | 'tertiary'
  | 'tertiary-critical'

const {
  ariaLabel,
  class: classProps = undefined,
  disabled,
  isExternal,
  loading,
  onClick = undefined,
  size = 'large',
  to = undefined,
  type = 'button',
  variant = 'primary',
} = defineProps<{
  ariaLabel: string
  class?: HTMLAttributes['class']
  disabled?: boolean
  isExternal?: boolean
  loading?: boolean
  // a returned promise shows the loading state until it settles
  onClick?: (event: MouseEvent) => unknown
  size?: AppButtonSize
  // an optional prop typed with all routes exceeds the union size Vue's prop types can represent (https://github.com/vuejs/core/issues/10514), so links take untyped route locations until that is fixed
  to?: string | RouteLocationAsPathGeneric | RouteLocationAsRelativeGeneric
  type?: ButtonHTMLAttributes['type']
  variant?: AppButtonVariant
}>()

defineSlots<{
  default?: () => unknown
  loading?: () => unknown
  prefix?: () => unknown
  suffix?: () => unknown
}>()

const { t } = useI18n()

const isPending = ref(false)
let isRunning = false
const handleClick = async (event: MouseEvent) => {
  // repeated clicks are dropped while a promise runs, also before its spinner shows
  if (isRunning) return

  const result = onClick?.(event)

  if (!(result instanceof Promise)) return

  isRunning = true

  try {
    await awaitWithPendingState(result, (value) => (isPending.value = value))
  } finally {
    isRunning = false
  }
}

const isLoading = computed(() => loading || isPending.value)
const isDisabled = computed(() => disabled || isLoading.value)

// a link cannot be disabled natively, so it is taken out of the tab order and `AppLink` blocks its clicks
const linkAttributes = computed(() => ({
  'aria-disabled': isDisabled.value || undefined,
  isColored: false,
  isDisabled: isDisabled.value,
  isExternal,
  // the global external link icon would become a flex item and take the button's gap
  'is-external-icon-disabled': true,
  onClick: handleClick,
  tabindex: isDisabled.value ? -1 : undefined,
  to,
}))
const buttonAttributes = computed(() => ({
  disabled: isDisabled.value,
  onClick: handleClick,
  type,
}))
</script>
