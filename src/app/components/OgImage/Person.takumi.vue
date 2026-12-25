<template>
  <OgFrame>
    <template #start>
      <img
        alt=""
        class="self-center rounded-full bg-[#1c3326] object-cover"
        height="352"
        :src="image || '/assets/static/images/blank-profile-picture.svg'"
        width="352"
      />
    </template>
    <span
      class="font-extrabold tracking-[-0.02em]"
      :class="
        titleLineCount > 2
          ? 'text-[60px] leading-[72px]'
          : 'text-[88px] leading-[96px]'
      "
      :style="getOgImageLineClamp(titleLineCount > 2 ? 3 : 2)"
    >
      {{ title }}
    </span>
    <span
      v-if="displayName"
      class="mt-2 text-[44px] leading-[56px] font-semibold text-[#aec0b3]"
      :style="getOgImageLineClamp(1)"
    >
      {{ `@${username}` }}
    </span>
    <span
      v-if="description"
      class="mt-6 text-[40px] leading-[56px] font-medium text-[#aec0b3]"
      :style="getOgImageLineClamp(titleLineCount === 1 ? 3 : 2)"
    >
      {{ description }}
    </span>
  </OgFrame>
</template>

<script setup lang="ts">
const {
  description = undefined,
  displayName = undefined,
  image = undefined,
  username,
} = defineProps<{
  description?: string
  displayName?: string
  image?: string
  username: string
}>()

const title = displayName || `@${username}`
// the text column is the frame's width without its edges, gap and photo
const titleLineCount = getOgImageTitleLineCount({ text: title, width: 672 })
</script>

<script lang="ts">
export default {
  name: 'OgImage',
}
</script>
