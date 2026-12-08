<template>
  <!-- a status capsule at the top center, between the top bar's corner buttons, as the bottom holds the navigation and each page's primary action -->
  <Toaster
    class="pointer-events-auto"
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
  />
</template>

<script setup lang="ts">
import { Toaster } from 'vue-sonner'
import type { ToasterProps } from 'vue-sonner'

const toastOptions: ToasterProps['toastOptions'] = {
  unstyled: true,
  // the toaster spans the viewport, so each capsule sizes to its content and centers itself
  style: { left: '50%', right: 'auto', width: 'max-content' },
  classes: {
    toast: [
      'flex min-h-11 -translate-x-1/2 items-center gap-2.5 rounded-[1.375rem] bg-glass-raised py-2 pr-4 pl-3 text-[0.9375rem]/5 text-fg-1 shadow-[0_0_0_0.5px_var(--line),0_8px_32px_rgb(0_0_0/14%)] backdrop-blur-xl backdrop-saturate-180',
      // 9.5rem keeps the top bar's back and action buttons (3rem each, 1rem inset, 0.75rem gap) uncovered, while an explanation needs more room and may briefly cover them
      'max-w-[min(24rem,100vw-9.5rem)] has-[[data-description]]:max-w-[min(28rem,100%)] has-[[data-description]]:items-start has-[[data-description]]:py-3',
      'scale-92 transition-[transform,scale,opacity,height]! duration-500! ease-[cubic-bezier(0.32,0.72,0,1)]! data-[mounted=true]:data-[removed=false]:scale-100 data-[swiping=true]:transition-none!',
      'motion-reduce:scale-100! motion-reduce:transition-opacity!',
      'data-[expanded=false]:data-[front=false]:*:opacity-0',
    ].join(' '),
    icon: 'relative flex size-5 shrink-0 [&_svg]:size-5',
    content: 'flex min-w-0 flex-col gap-0.5',
    title: 'font-semibold',
    description: 'text-[0.8125rem]/[1.125rem] font-normal text-fg-2',
    actionButton:
      '-mr-2 ml-1 h-8 shrink-0 cursor-pointer rounded-full bg-fg-1/8 px-3.5 text-sm font-semibold text-fg-1',
    success: '[&_[data-icon]]:text-link',
    error: '[&_[data-icon]]:text-error',
    warning: '[&_[data-icon]]:text-warning',
    info: '[&_[data-icon]]:text-info',
  },
}
</script>

<style>
@import url('vue-sonner/style.css');
</style>
