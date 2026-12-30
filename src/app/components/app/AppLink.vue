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
      @leave="emit('leave', $event)"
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
  leave: [url: string]
}>()

// data
const isDrawerExternalLinkOpen = ref(false)
const isInDrawer = inject(drawerLinkReplaceKey, false)

// computations
const classComputed = computed(() =>
  [
    'rounded',
    ...(isColored ? ['text-link'] : []),
    ...(isDisabled ? ['disabled'] : []),
    ...(isUnderlined ? ['underline'] : []),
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
