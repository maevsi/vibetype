<template>
  <!-- z-1000 for above map; the floating bar sits over a fade into the page and reaches into the home indicator's area by 14px, as the system tab bars do -->
  <nav
    :aria-label="t('nav')"
    :class="
      cn(
        'sticky bottom-0 z-1000 bg-[linear-gradient(var(--surface-fade),var(--surface)_22%)] px-2 pt-2 pb-[max(--spacing(2),calc(env(safe-area-inset-bottom)-14px))]',
        classProps,
      )
    "
  >
    <div
      class="mx-auto flex h-16 w-full max-w-lg gap-1 rounded-bar bg-surface-glass p-1 shadow-float backdrop-blur-[20px] backdrop-saturate-140 dark:shadow-[inset_0_0_0_1px_var(--border)]"
    >
      <LayoutMenuItemList />
    </div>
  </nav>
</template>

<script setup lang="ts">
import type { HtmlHTMLAttributes } from 'vue'

import { cn } from '@/utils/shadcn'

const { class: classProps = undefined } = defineProps<{
  class?: HtmlHTMLAttributes['class']
}>()

const { t } = useI18n()
</script>

<i18n lang="yaml">
de:
  nav: Untere
en:
  nav: Bottom
</i18n>
