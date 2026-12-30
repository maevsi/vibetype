<template>
  <canvas
    ref="canvas"
    :class="cn('pointer-events-none fixed inset-0 size-full', classProps)"
    data-slot="celebration"
  />
</template>

<script setup lang="ts">
import type { HtmlHTMLAttributes } from 'vue'

import { cn } from '@/utils/shadcn'

const { class: classProps = undefined } = defineProps<{
  class?: HtmlHTMLAttributes['class']
}>()

const templateCanvas = useTemplateRef('canvas')

// methods
// with Reduce Motion the moment passes without confetti
const play = async () => {
  if (
    !templateCanvas.value ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return

  const JSConfetti = (await import('js-confetti')).default
  const confetti = new JSConfetti({ canvas: templateCanvas.value })
  confetti.addConfetti()
}

defineExpose({ play })
</script>
