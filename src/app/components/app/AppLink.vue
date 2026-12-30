<template>
  <NuxtLink
    :aria-label
    :class="cn(classComputed, classProps)"
    :disabled="isDisabled"
    :external="isExternal"
    :is-external-icon-disabled="isLeavingSiteUntrusted || undefined"
    :replace="isInDrawer"
    :target="targetComputed"
    :to
    @click="onClick"
  >
    <slot />
    <AppExternalLinkDrawer
      v-if="isLeavingSiteUntrusted"
      v-model="isDrawerExternalLinkOpen"
      :url="to.toString()"
    />
  </NuxtLink>
</template>

<script setup lang="ts">
import type { HtmlHTMLAttributes } from 'vue'
import type { RouteLocationRaw } from 'vue-router'

import type { NuxtLinkProps } from '#app'
import { cn } from '@/utils/shadcn'

const {
  ariaLabel = undefined,
  class: classProps = undefined,
  isDisabled,
  isColored = true,
  isExternal,
  isUnderlined,
  target = undefined,
  to,
} = defineProps<
  {
    ariaLabel?: string
    isDisabled?: boolean
    isColored?: boolean
    isExternal?: boolean
    isUnderlined?: boolean
    target?: NuxtLinkProps['target']
    to: RouteLocationRaw
  } & { class?: HtmlHTMLAttributes['class'] }
>()

const emit = defineEmits<{
  click: [event: MouseEvent]
}>()

// data
const isDrawerExternalLinkOpen = ref(false)
const isInDrawer = inject(drawerLinkReplaceKey, false)

// computations
// a text link is black, so its underline is what sets it apart from the text around it
const classComputed = computed(() =>
  [
    'rounded',
    ...(isColored
      ? [
          'font-semibold text-fg-1 underline decoration-border underline-offset-3 hover:decoration-2',
        ]
      : []),
    ...(isDisabled ? ['disabled'] : []),
    // an uncolored link keeps an underline in its own color, as it sits on a colored background
    ...(!isColored && isUnderlined ? ['underline'] : []),
  ].join(' '),
)
const isLeavingSite = computed(() => /^(ftp|http(s)?):\/\//.test(to.toString()))
const isLeavingSiteUntrusted = computed(
  () => isLeavingSite.value && !getIsTrustedUrl(to.toString()),
)
const isMailto = computed(() => /^mailto:/.test(to.toString()))
const targetComputed = computed(
  () =>
    target || (isLeavingSite.value || isMailto.value ? '_blank' : undefined),
)

// methods
const onClick = (event: MouseEvent) => {
  if (isLeavingSiteUntrusted.value) {
    event.preventDefault()
    isDrawerExternalLinkOpen.value = true
  }

  emit('click', event)
}
</script>
