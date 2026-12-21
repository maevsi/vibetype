<script setup lang="ts">
import { useSiteUrl } from '#server/utils/networking'
import {
  EMAIL_IMAGE_PATH_LOGO,
  EMAIL_IMAGE_PATH_LOGO_DARK,
} from '#shared/utils/assets'

const { locale } = defineProps<{
  locale: AppLocale
}>()

const { siteUrl } = useSiteUrl()
const logoSrc = new URL(EMAIL_IMAGE_PATH_LOGO, siteUrl).href
const logoDarkSrc = new URL(EMAIL_IMAGE_PATH_LOGO_DARK, siteUrl).href

// data
const locales = {
  de: {
    logo: (siteName: string) => `${siteName}s Logo`,
    siteName: 'Vibetype'.toUpperCase(),
  },
  en: {
    logo: (siteName: string) => `${siteName}'s logo`,
    siteName: 'Vibetype'.toUpperCase(),
  },
}
const t = locales[locale]
</script>

<template>
  <ESection style="padding-top: 24px">
    <ERow>
      <EColumn>
        <ELink :href="siteUrl" style="display: inline-block">
          <EImg
            :alt="t.logo(t.siteName)"
            class="logo-light"
            height="22"
            :src="logoSrc"
            width="115"
          />
          <EImg
            :alt="t.logo(t.siteName)"
            class="logo-dark"
            height="22"
            :src="logoDarkSrc"
            style="display: none; mso-hide: all"
            width="115"
          />
        </ELink>
      </EColumn>
    </ERow>
  </ESection>
</template>
