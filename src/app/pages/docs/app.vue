<template>
  <div class="flex flex-1 flex-col">
    <LayoutTopBar>{{ t('title') }}</LayoutTopBar>
    <LayoutPage>
      <div class="flex flex-1 flex-col items-center justify-center gap-8">
        <div class="flex flex-col items-center gap-2 text-center">
          <div
            class="mb-4 flex size-20 items-center justify-center rounded-large bg-surface-raised"
          >
            <AppIconLogo class="size-12" />
          </div>
          <h2 class="text-heading-medium text-balance text-fg-1">
            {{ t('descriptionTitle') }}
          </h2>
          <p class="text-body text-pretty text-fg-2">
            {{ t('descriptionContent') }}
          </p>
        </div>
        <!-- the code links back to this page, which sends the scanning phone to its own store -->
        <div class="rounded-large bg-white p-4">
          <QrcodeVue
            :aria-label="t('qrCode')"
            :margin="0"
            render-as="svg"
            :size="192"
            :value="url"
          />
        </div>
        <div class="grid w-full gap-2 sm:grid-cols-2">
          <AppButton
            :aria-label="t('appStore')"
            is-external
            to="https://apps.apple.com/us/app/vibetype/id6473071992"
            variant="secondary"
          >
            {{ t('appStore') }}
            <template #prefix>
              <AppIconAppStore />
            </template>
          </AppButton>
          <AppButton
            :aria-label="t('googlePlay')"
            is-external
            to="https://play.google.com/store/apps/details?id=si.maev.twa"
            variant="secondary"
          >
            {{ t('googlePlay') }}
            <template #prefix>
              <AppIconGooglePlay />
            </template>
          </AppButton>
        </div>
      </div>
    </LayoutPage>
  </div>
</template>

<script setup lang="ts">
import QrcodeVue from 'qrcode.vue'
import { UAParser } from 'ua-parser-js'

// redirect
const { isApp } = usePlatform()

if (isApp) {
  await navigateTo('/', { replace: true })
} else {
  const { ssrContext } = useNuxtApp()
  const userAgent = import.meta.server
    ? ssrContext?.event.headers.get('user-agent')
    : navigator.userAgent

  if (userAgent) {
    const { os } = UAParser(userAgent)

    if (os.is('Android')) {
      await navigateTo(
        'https://play.google.com/store/apps/details?id=si.maev.twa',
        { external: true, replace: true },
      )
    }

    // only the client can tell an iPad, which reports itself as a Mac
    if (os.is('iOS') || (import.meta.client && getIsIos(navigator))) {
      await navigateTo('https://apps.apple.com/us/app/vibetype/id6473071992', {
        external: true,
        replace: true,
      })
    }
  }
}

// page
const { t } = useI18n()
const localePath = useLocalePath()
const { siteUrlTyped: siteUrl } = useSiteUrl()
const url = new URL(localePath('docs-app'), siteUrl).href
const title = t('title')
useHeadDefault({ title })
</script>

<i18n lang="yaml">
de:
  appStore: "@.upper:{'globalSiteName'} im App Store"
  descriptionContent: Scanne den Code mit deinem Handy, um die App von @.upper:{'globalSiteName'} zu installieren.
  descriptionTitle: Verpasse keine Veranstaltung.
  googlePlay: "@.upper:{'globalSiteName'} in Google Play"
  qrCode: QR-Code, der zur App führt
  title: App
en:
  appStore: "@.upper:{'globalSiteName'} on the App Store"
  descriptionContent: Scan the code with your phone to install the @.upper:{'globalSiteName'} app.
  descriptionTitle: Don't miss any events.
  googlePlay: "@.upper:{'globalSiteName'} on Google Play"
  qrCode: QR code leading to the app
  title: App
</i18n>
