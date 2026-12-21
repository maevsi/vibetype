<template>
  <AvatarRoot
    :class="
      cn(
        'inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full text-initials select-none data-[size=large]:size-24 data-[size=large]:text-heading-large data-[size=small]:size-7 data-[size=small]:text-initials-small',
        'data-[color=1]:bg-avatar-1 data-[color=1]:text-on-avatar-1 data-[color=2]:bg-avatar-2 data-[color=2]:text-on-avatar-2 data-[color=3]:bg-avatar-3 data-[color=3]:text-on-avatar-3 data-[color=4]:bg-avatar-4 data-[color=4]:text-on-avatar-4',
        classProps,
      )
    "
    :data-color="color"
    :data-size="size"
    data-slot="avatar"
  >
    <AvatarImage v-if="src" :alt class="size-full object-cover" :src />
    <!-- the delay keeps the initials from flashing up before a photo that loads quickly -->
    <AvatarFallback aria-hidden="true" :delay-ms="src ? 600 : undefined">
      {{ initials }}
    </AvatarFallback>
  </AvatarRoot>
</template>

<script setup lang="ts">
import { AvatarFallback, AvatarImage, AvatarRoot } from 'reka-ui'
import type { HTMLAttributes } from 'vue'

import { cn } from '@/utils/shadcn'

const {
  alt = '',
  class: classProps = undefined,
  name,
  seed,
  size = 'default',
  src = undefined,
} = defineProps<{
  // beside the person's name the photo repeats it, so it stays out of the accessible name by default
  alt?: string
  class?: HTMLAttributes['class']
  name: string
  // the person's id, so that one person keeps one color everywhere
  seed: string
  size?: 'default' | 'large' | 'small'
  src?: string
}>()

// computations
const color = computed(
  () =>
    ([...seed].reduce((sum, character) => sum + character.charCodeAt(0), 0) %
      4) +
    1,
)
// the first letters of the first two words, so a username alone gives one
const initials = computed(() =>
  name
    .split(/\s+/)
    .map((word) => word.match(/[\p{L}\p{N}]/u)?.[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toLocaleUpperCase(),
)
</script>
