<template>
  <OgFrame>
    <span
      class="font-extrabold tracking-[-0.02em]"
      :class="
        isTitleLong
          ? 'text-[60px] leading-[72px]'
          : 'text-[88px] leading-[96px]'
      "
      :style="getOgImageLineClamp(isTitleLong ? 3 : 2)"
    >
      {{ title }}
    </span>
    <div
      v-if="dateText || location || username"
      class="mt-8 flex flex-col gap-[16px] text-[40px] leading-[56px] font-semibold text-[#aec0b3]"
    >
      <div v-if="dateText" class="flex items-center gap-[24px]">
        <svg
          fill="none"
          height="48"
          stroke="#aec0b3"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="1.5"
          viewBox="0 0 24 24"
          width="48"
        >
          <path
            d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"
          />
        </svg>
        <span class="font-bold text-white" :style="getOgImageLineClamp(1)">
          {{ dateText }}
        </span>
      </div>
      <div v-if="location" class="flex items-center gap-[24px]">
        <svg
          fill="none"
          height="48"
          stroke="#aec0b3"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="1.5"
          viewBox="0 0 24 24"
          width="48"
        >
          <path d="M15 10.5a3 3 0 1 1-6 0a3 3 0 0 1 6 0" />
          <path
            d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0"
          />
        </svg>
        <span :style="getOgImageLineClamp(1)">{{ location }}</span>
      </div>
      <div
        v-if="username && !(isTitleLong && dateText && location)"
        class="flex items-center gap-[24px]"
      >
        <svg
          fill="none"
          height="48"
          stroke="#aec0b3"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="1.5"
          viewBox="0 0 24 24"
          width="48"
        >
          <path
            d="M15.75 6a3.75 3.75 0 1 1-7.5 0a3.75 3.75 0 0 1 7.5 0M4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.9 17.9 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632"
          />
        </svg>
        <span :style="getOgImageLineClamp(1)">
          {{ displayName || `@${username}` }}
        </span>
      </div>
    </div>
    <span
      v-else-if="description"
      class="mt-6 text-[40px] leading-[56px] font-medium text-[#aec0b3]"
      :style="getOgImageLineClamp(3)"
    >
      {{ description }}
    </span>
    <template #end>
      <img
        alt=""
        class="rounded-[64px] bg-[#1c3326] object-cover"
        height="502"
        :src="image || '/assets/static/images/event/party.jpg'"
        width="352"
      />
    </template>
  </OgFrame>
</template>

<script setup lang="ts">
const {
  description = undefined,
  displayName = undefined,
  image = undefined,
  locale = 'en',
  location = undefined,
  start = undefined,
  timeZone = undefined,
  title,
  username = undefined,
} = defineProps<{
  description?: string
  displayName?: string
  image?: string
  locale?: string
  location?: string
  start?: string
  timeZone?: string
  title: string
  username?: string
}>()

// formatted here instead of on the page so the url only carries raw values
const getDatePart = (options: Intl.DateTimeFormatOptions) =>
  start
    ? new Intl.DateTimeFormat(locale, { timeZone, ...options }).format(
        new Date(start),
      )
    : undefined

const dateText = start
  ? `${getDatePart({ day: 'numeric', month: 'short', weekday: 'short' })} · ${getDatePart({ hour: 'numeric', minute: '2-digit' })}`
  : undefined

// the left column is the frame's width without its edges, gap and photo
const isTitleLong = getOgImageTitleLineCount({ text: title, width: 672 }) > 2
</script>

<script lang="ts">
export default {
  name: 'OgImage',
}
</script>
