<template>
  <div class="flex flex-1 flex-col">
    <div
      class="flex w-full max-w-2xl flex-1 flex-col gap-10 self-center p-4"
      data-slot="page-content"
    >
      <slot />
    </div>
    <!-- the bar with the page's main action floats over a fade into the page, and keeps clear of the home indicator -->
    <div
      v-if="$slots.bottom"
      class="sticky bottom-0 z-10 bg-[linear-gradient(var(--surface-fade),var(--surface)_--spacing(6))] px-4 pt-6 pb-[max(--spacing(4),env(safe-area-inset-bottom))]"
    >
      <div
        class="mx-auto flex w-full max-w-160 flex-col items-center gap-2 rounded-card bg-surface-glass p-3 shadow-float backdrop-blur-[20px] backdrop-saturate-140 dark:shadow-[inset_0_0_0_1px_var(--border)]"
      >
        <slot name="bottom" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const slots = useSlots()

useBottomBar(() => !!slots.bottom)
</script>
