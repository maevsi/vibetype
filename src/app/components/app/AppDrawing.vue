<template>
  <component
    :is="drawing"
    :aria-hidden="label ? undefined : 'true'"
    :aria-label="label"
    :class="cn('size-12 shrink-0 overflow-visible text-fg-1', classProps)"
    data-slot="drawing"
    :data-variant="variant"
    :role="label ? 'img' : undefined"
  />
</template>

<script setup lang="ts">
import type { HtmlHTMLAttributes } from 'vue'

import { cn } from '@/utils/shadcn'

// each drawing loads on its own, so a page fetches only the ones it shows
const drawings = {
  bell: () => import('~icons/vibetype-drawing/bell'),
  'bell-lines': () => import('~icons/vibetype-drawing/bell-lines'),
  book: () => import('~icons/vibetype-drawing/book'),
  'book-lines': () => import('~icons/vibetype-drawing/book-lines'),
  bookmark: () => import('~icons/vibetype-drawing/bookmark'),
  'bookmark-lines': () => import('~icons/vibetype-drawing/bookmark-lines'),
  cake: () => import('~icons/vibetype-drawing/cake'),
  'cake-lines': () => import('~icons/vibetype-drawing/cake-lines'),
  calendar: () => import('~icons/vibetype-drawing/calendar'),
  'calendar-lines': () => import('~icons/vibetype-drawing/calendar-lines'),
  camera: () => import('~icons/vibetype-drawing/camera'),
  'camera-lines': () => import('~icons/vibetype-drawing/camera-lines'),
  clock: () => import('~icons/vibetype-drawing/clock'),
  'clock-lines': () => import('~icons/vibetype-drawing/clock-lines'),
  compass: () => import('~icons/vibetype-drawing/compass'),
  'compass-lines': () => import('~icons/vibetype-drawing/compass-lines'),
  draft: () => import('~icons/vibetype-drawing/draft'),
  'draft-lines': () => import('~icons/vibetype-drawing/draft-lines'),
  flag: () => import('~icons/vibetype-drawing/flag'),
  'flag-lines': () => import('~icons/vibetype-drawing/flag-lines'),
  gift: () => import('~icons/vibetype-drawing/gift'),
  'gift-lines': () => import('~icons/vibetype-drawing/gift-lines'),
  globe: () => import('~icons/vibetype-drawing/globe'),
  'globe-lines': () => import('~icons/vibetype-drawing/globe-lines'),
  heart: () => import('~icons/vibetype-drawing/heart'),
  'heart-lines': () => import('~icons/vibetype-drawing/heart-lines'),
  house: () => import('~icons/vibetype-drawing/house'),
  'house-lines': () => import('~icons/vibetype-drawing/house-lines'),
  image: () => import('~icons/vibetype-drawing/image'),
  'image-lines': () => import('~icons/vibetype-drawing/image-lines'),
  infinity: () => import('~icons/vibetype-drawing/infinity'),
  'infinity-lines': () => import('~icons/vibetype-drawing/infinity-lines'),
  laptop: () => import('~icons/vibetype-drawing/laptop'),
  'laptop-lines': () => import('~icons/vibetype-drawing/laptop-lines'),
  link: () => import('~icons/vibetype-drawing/link'),
  'link-lines': () => import('~icons/vibetype-drawing/link-lines'),
  lock: () => import('~icons/vibetype-drawing/lock'),
  'lock-lines': () => import('~icons/vibetype-drawing/lock-lines'),
  mail: () => import('~icons/vibetype-drawing/mail'),
  'mail-lines': () => import('~icons/vibetype-drawing/mail-lines'),
  names: () => import('~icons/vibetype-drawing/names'),
  'names-lines': () => import('~icons/vibetype-drawing/names-lines'),
  no: () => import('~icons/vibetype-drawing/no'),
  'no-lines': () => import('~icons/vibetype-drawing/no-lines'),
  offline: () => import('~icons/vibetype-drawing/offline'),
  'offline-lines': () => import('~icons/vibetype-drawing/offline-lines'),
  party: () => import('~icons/vibetype-drawing/party'),
  'party-lines': () => import('~icons/vibetype-drawing/party-lines'),
  people: () => import('~icons/vibetype-drawing/people'),
  'people-lines': () => import('~icons/vibetype-drawing/people-lines'),
  pin: () => import('~icons/vibetype-drawing/pin'),
  'pin-lines': () => import('~icons/vibetype-drawing/pin-lines'),
  plug: () => import('~icons/vibetype-drawing/plug'),
  'plug-lines': () => import('~icons/vibetype-drawing/plug-lines'),
  repeat: () => import('~icons/vibetype-drawing/repeat'),
  'repeat-lines': () => import('~icons/vibetype-drawing/repeat-lines'),
  search: () => import('~icons/vibetype-drawing/search'),
  'search-lines': () => import('~icons/vibetype-drawing/search-lines'),
  seat: () => import('~icons/vibetype-drawing/seat'),
  'seat-lines': () => import('~icons/vibetype-drawing/seat-lines'),
  send: () => import('~icons/vibetype-drawing/send'),
  'send-lines': () => import('~icons/vibetype-drawing/send-lines'),
  shield: () => import('~icons/vibetype-drawing/shield'),
  'shield-lines': () => import('~icons/vibetype-drawing/shield-lines'),
  signpost: () => import('~icons/vibetype-drawing/signpost'),
  'signpost-lines': () => import('~icons/vibetype-drawing/signpost-lines'),
  spark: () => import('~icons/vibetype-drawing/spark'),
  'spark-lines': () => import('~icons/vibetype-drawing/spark-lines'),
  tag: () => import('~icons/vibetype-drawing/tag'),
  'tag-lines': () => import('~icons/vibetype-drawing/tag-lines'),
  tally: () => import('~icons/vibetype-drawing/tally'),
  'tally-lines': () => import('~icons/vibetype-drawing/tally-lines'),
  teapot: () => import('~icons/vibetype-drawing/teapot'),
  'teapot-lines': () => import('~icons/vibetype-drawing/teapot-lines'),
  text: () => import('~icons/vibetype-drawing/text'),
  'text-lines': () => import('~icons/vibetype-drawing/text-lines'),
  ticket: () => import('~icons/vibetype-drawing/ticket'),
  'ticket-lines': () => import('~icons/vibetype-drawing/ticket-lines'),
  trophy: () => import('~icons/vibetype-drawing/trophy'),
  'trophy-lines': () => import('~icons/vibetype-drawing/trophy-lines'),
  user: () => import('~icons/vibetype-drawing/user'),
  'user-lines': () => import('~icons/vibetype-drawing/user-lines'),
  yes: () => import('~icons/vibetype-drawing/yes'),
  'yes-lines': () => import('~icons/vibetype-drawing/yes-lines'),
}

type DrawingName = Exclude<keyof typeof drawings, `${string}-lines`>

const {
  class: classProps = undefined,
  label = undefined,
  name,
  variant = 'filled',
} = defineProps<{
  class?: HtmlHTMLAttributes['class']
  // names the drawing for assistive technology, without it the drawing is decorative
  label?: string
  name: DrawingName
  // lines only, for what is not chosen or filled in yet
  variant?: 'filled' | 'lines'
}>()

const drawing = computed(() => {
  const drawingKey: keyof typeof drawings =
    variant === 'lines' ? `${name}-lines` : name

  return defineAsyncComponent(drawings[drawingKey])
})
</script>
