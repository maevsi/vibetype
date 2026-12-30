<script setup lang="ts">
const { href } = defineProps<{
  href: string
}>()

const style = {
  color: '#000',
  fontWeight: 600,
  textDecoration: 'underline',
  textDecorationColor: '#e3e4e3',
  textUnderlineOffset: '3px',
  whiteSpace: 'nowrap',
}
</script>

<template>
  <ELink class="link" :href :style>
    <slot />
  </ELink>
</template>
