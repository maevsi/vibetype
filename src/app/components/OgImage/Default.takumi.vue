<template>
  <OgFrame>
    <div class="flex gap-[24px]">
      <img
        v-for="photo in ['conference', 'party', 'crowd']"
        :key="photo"
        alt=""
        class="rounded-[32px] bg-[#1c3326] object-cover"
        :height="isTitleLong ? 228 : 300"
        :src="`/assets/static/images/event/${photo}.jpg`"
        width="341"
      />
    </div>
    <span
      class="mt-10 text-[60px] leading-[72px] font-extrabold tracking-[-0.02em]"
      :style="getOgImageLineClamp(isTitleLong ? 2 : 1)"
    >
      {{ title }}
    </span>
  </OgFrame>
</template>

<script setup lang="ts">
const { title } = defineProps<{
  title: string
}>()

// a title that needs a second line takes its room from the photos, in the
// frame's width without its edges
const isTitleLong =
  getOgImageTitleLineCount({ fontSize: 60, text: title, width: 1072 }) > 1
</script>
