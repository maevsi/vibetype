<script setup lang="ts">
import { useSiteUrl } from '#server/utils/networking'
import { THEME_COLOR_DARK } from '#shared/utils/constants'

import AppLogo from './AppLogo.vue'

const { locale, title } = defineProps<{
  locale: AppLocale
  title: string
}>()

defineOptions({
  name: 'AppEmail',
})

const { siteUrl } = useSiteUrl()
const fontUrl = new URL(
  '/assets/static/fonts/raleway-latin-wght-normal.woff2',
  siteUrl,
).href

// inline styles stay the light default for clients that ignore these media queries
const colorSchemeStyle = `
  :root {
    color-scheme: light dark;
    supported-color-schemes: light dark;
  }

  @media (min-width: 600px) {
    .container {
      padding: 0 40px !important;
    }
  }

  @media (prefers-color-scheme: dark) {
    .background {
      background-color: ${THEME_COLOR_DARK} !important;
    }

    .button {
      background-color: #158428 !important;
    }

    .link {
      color: #fff !important;
      text-decoration-color: #333533 !important;
    }

    .logo-dark {
      display: block !important;
    }

    .logo-light {
      display: none !important;
    }

    .profile-picture {
      filter: invert(1);
    }

    .rule {
      border-color: #333533 !important;
    }

    .text {
      color: #fff !important;
    }

    .text-secondary {
      color: #a9aeaa !important;
    }
  }
`
</script>

<template>
  <EHtml :lang="locale">
    <EHead>
      <title>
        {{ title }}
      </title>
      <meta content="light dark" name="color-scheme" />
      <meta content="light dark" name="supported-color-schemes" />
      <EStyle>{{ colorSchemeStyle }}</EStyle>
      <EFont
        :fallback-font-family="['Helvetica', 'Arial', 'sans-serif']"
        font-family="Raleway"
        :web-font="{
          url: fontUrl,
          format: 'woff2',
        }"
      />
    </EHead>
    <EBody class="background" style="margin: 0">
      <EContainer
        class="background container"
        style="background-color: #fff; max-width: 680px; padding: 0 16px"
      >
        <AppLogo :locale />
        <slot />
      </EContainer>
    </EBody>
  </EHtml>
</template>
