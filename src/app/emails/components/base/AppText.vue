<script setup lang="ts">
const { variant = 'body' } = defineProps<{
  variant?: 'body' | 'lead' | 'legal' | 'note' | 'title'
}>()

// mail programs don't know the app's color names, so the values are written out
const styles = {
  body: {
    color: '#000',
    fontSize: '16px',
    fontWeight: 500,
    lineHeight: '24px',
    margin: '16px 0 0',
  },
  lead: {
    color: '#474a48',
    fontSize: '16px',
    fontWeight: 500,
    lineHeight: '24px',
    margin: '4px 0 0',
  },
  legal: {
    color: '#474a48',
    fontSize: '12px',
    fontWeight: 600,
    lineHeight: '16px',
    margin: '4px 0 0',
  },
  note: {
    color: '#474a48',
    fontSize: '14px',
    fontWeight: 500,
    lineHeight: '20px',
    margin: '12px 0 0',
  },
  title: {
    color: '#000',
    fontSize: '26px',
    fontWeight: 700,
    letterSpacing: '-0.02em',
    lineHeight: '32px',
    margin: '24px 0 0',
  },
}
</script>

<template>
  <EHeading v-if="variant === 'title'" class="text" :style="styles.title">
    <slot />
  </EHeading>
  <EText
    v-else
    :class="['text', { 'text-secondary': variant !== 'body' }]"
    :style="styles[variant]"
  >
    <slot />
  </EText>
</template>
