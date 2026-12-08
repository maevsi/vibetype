<template>
  <!-- clips instead of hiding the overflow, as a hidden overflow would make the frame the toolbar's scroll container and keep it from sticking -->
  <div
    class="flex flex-col overflow-clip rounded-medium bg-surface-raised ring-1 ring-line ring-inset focus-within:ring-2 focus-within:ring-action-primary has-[[aria-invalid=true]]:ring-2 has-[[aria-invalid=true]]:ring-error"
    data-slot="editor-frame"
  >
    <!-- sticks below the top bar, which is `h-16` -->
    <div
      :aria-label="toolbarLabel"
      class="sticky top-16 z-1 mx-px mt-px flex flex-wrap items-center gap-x-2 gap-y-1 rounded-t-medium border-b border-line bg-surface-raised px-2 py-1"
      role="group"
    >
      <slot name="toolbar" />
    </div>
    <slot />
  </div>
</template>

<script setup lang="ts">
const { toolbarLabel } = defineProps<{
  toolbarLabel: string
}>()
</script>
