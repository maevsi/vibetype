<script setup lang="ts">
import { useSiteUrl } from '#server/utils/networking'
import { EMAIL_IMAGE_PATH_PROFILE_PICTURE_JONAS } from '#shared/utils/assets'
import AppText from './base/AppText.vue'

const { locale } = defineProps<{
  locale: AppLocale
}>()

// data
const { siteUrl } = useSiteUrl()
const profilePictureSrc = new URL(
  EMAIL_IMAGE_PATH_PROFILE_PICTURE_JONAS,
  siteUrl,
).href
const authorName = 'Jonas Thelemann'
const authorWebsite = 'https://jonas-thelemann.de/'
const locales = {
  de: {
    author: (siteName: string) => `${siteName}s Autor`,
    profilePicture: 'Profilbild',
    siteName: 'Vibetype'.toUpperCase(),
  },
  en: {
    author: (siteName: string) => `${siteName}'s author`,
    profilePicture: 'Profile picture',
    siteName: 'Vibetype'.toUpperCase(),
  },
}
const t = locales[locale]
</script>

<template>
  <ESection style="padding-top: 32px">
    <ERow>
      <EColumn style="width: 52px">
        <ELink :href="authorWebsite">
          <EImg
            :alt="t.profilePicture"
            class="profile-picture"
            height="40"
            :src="profilePictureSrc"
            style="border-radius: 9999px"
            width="40"
          />
        </ELink>
      </EColumn>
      <EColumn style="vertical-align: middle">
        <AppText style="font-weight: 600; line-height: 20px; margin: 0">
          {{ authorName }}
        </AppText>
        <AppText style="margin: 0" variant="note">
          {{ t.author(t.siteName) }}
        </AppText>
      </EColumn>
    </ERow>
  </ESection>
</template>
