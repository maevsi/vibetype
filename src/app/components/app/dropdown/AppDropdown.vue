<template>
  <DropdownMenu>
    <DropdownMenuTrigger :aria-label>
      <slot name="trigger" />
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" class="rounded-medium border-none">
      <slot />
    </DropdownMenuContent>
  </DropdownMenu>
</template>

<script setup lang="ts">
// names the trigger where its icon's own label does not describe the menu
const { ariaLabel = undefined } = defineProps<{ ariaLabel?: string }>()
</script>
