<template>
  <!-- a status capsule at the top center, between the top bar's corner buttons, as the bottom holds the navigation and each page's primary action -->
  <!-- the toaster is a polite live region, so each message is read out once without moving focus -->
  <Toaster
    class="pointer-events-auto"
    :container-aria-label="t('notifications')"
    :mobile-offset="{ top: 10 }"
    :offset="{ top: 10 }"
    position="top-center"
    :style="{
      left: '0.5rem',
      right: '0.5rem',
      width: 'auto',
      transform: 'none',
    }"
    :toast-options
    :visible-toasts="1"
  >
    <template #close-icon>
      <IHeroiconsXMark aria-hidden="true" class="size-4" />
    </template>
    <template #error-icon>
      <IHeroiconsExclamationCircle aria-hidden="true" />
    </template>
    <template #info-icon>
      <IHeroiconsInformationCircle aria-hidden="true" />
    </template>
    <template #success-icon>
      <IHeroiconsCheckCircle aria-hidden="true" />
    </template>
    <template #warning-icon>
      <IHeroiconsExclamationTriangle aria-hidden="true" />
    </template>
  </Toaster>
</template>

<script setup lang="ts">
import { Toaster } from 'vue-sonner'
import type { ToasterProps } from 'vue-sonner'

const { t } = useI18n()

// a capsule for a few words, a card once an explanation follows; the close button comes first in the markup, so the grid places every part in its column
const toastOptions = computed<ToasterProps['toastOptions']>(() => ({
  closeButtonAriaLabel: t('close'),
  unstyled: true,
  // the toaster spans the viewport, so each capsule sizes to its content and centers itself
  style: { left: '50%', right: 'auto', width: 'max-content' },
  classes: {
    toast: [
      'grid min-h-11 -translate-x-1/2 grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center rounded-3xl bg-surface-sheet py-3 pr-5 pl-4 text-fg-1 shadow-float dark:shadow-[inset_0_0_0_1px_var(--border)]',
      // 9.5rem keeps the top bar's back and action buttons (3rem each, 1rem inset, 0.75rem gap) uncovered, while an explanation needs more room and may briefly cover them
      'max-w-[min(24rem,100vw-9.5rem)] has-[[data-description]]:max-w-[min(28rem,100%)] has-[[data-description]]:items-start has-[[data-description]]:rounded-card has-[[data-description]]:pr-4',
      '[&:has([data-description])>[data-action]]:col-start-2 [&:has([data-description])>[data-action]]:row-start-2 [&:has([data-description])>[data-action]]:mt-1 [&:has([data-description])>[data-action]]:ml-0 [&:has([data-description])>[data-action]]:justify-self-start',
      'scale-92 transition-[transform,scale,opacity,height]! duration-500! ease-[cubic-bezier(0.32,0.72,0,1)]! data-[mounted=true]:data-[removed=false]:scale-100 data-[swiping=true]:transition-none!',
      'motion-reduce:scale-100! motion-reduce:transition-opacity!',
      'data-[expanded=false]:data-[front=false]:*:opacity-0',
    ].join(' '),
    icon: 'col-start-1 row-start-1 mr-3 flex size-5 shrink-0 self-start [&_svg]:size-5',
    content: 'col-start-2 row-start-1 flex min-w-0 flex-col gap-0.5',
    title: 'text-headline',
    description: 'text-body-small text-fg-2',
    actionButton:
      '-my-3 ml-1 inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center text-body-small-emphasized whitespace-nowrap text-fg-1 underline decoration-border underline-offset-3 col-start-3 row-start-1',
    closeButton:
      '-my-3 -mr-3 ml-1 flex size-11 shrink-0 cursor-pointer items-center justify-center text-fg-3 col-start-4 row-start-1',
    error: '[&_[data-icon]]:text-error',
  },
}))
</script>

<style>
@import url('vue-sonner/style.css');
</style>

<i18n lang="yaml">
de:
  close: Schließen
  notifications: Mitteilungen
en:
  close: Close
  notifications: Notifications
</i18n>
