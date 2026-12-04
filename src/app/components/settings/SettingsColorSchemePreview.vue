<template>
  <span
    aria-hidden="true"
    class="relative block size-full"
    data-slot="color-scheme-preview"
  >
    <!-- the tile has to show its own scheme regardless of the current one, so the colors are fixed -->
    <template v-if="scheme === 'system'">
      <SettingsColorSchemePreviewDrawing is-dark />
      <SettingsColorSchemePreviewDrawing
        class="absolute inset-0 [clip-path:polygon(0_0,100%_0,0_100%)]"
      />
    </template>
    <SettingsColorSchemePreviewDrawing v-else :is-dark="scheme === 'dark'" />
  </span>
</template>

<script setup lang="ts">
defineProps<{
  scheme: 'dark' | 'light' | 'system'
}>()
</script>
