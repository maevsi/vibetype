<template>
  <div class="flex flex-1 flex-col">
    <LayoutTopBar>{{ t('descriptionTitle') }}</LayoutTopBar>
    <LayoutPage>
      <div
        class="flex flex-1 flex-col justify-center gap-8 rounded-medium p-8 text-center"
      >
        <div class="flex flex-col gap-4">
          <div>
            {{ t('descriptionContent') }}
          </div>
        </div>
        <div class="flex flex-col justify-center gap-4 lg:flex-row lg:gap-8">
          <AppCardButton
            is-external
            :title="t('appStore')"
            to="https://apps.apple.com/us/app/vibetype/id6473071992"
          >
            <AppIconAppStore />
          </AppCardButton>
          <AppCardButton
            class="lg:h-32"
            is-external
            :title="t('googlePlay')"
            to="https://play.google.com/store/apps/details?id=si.maev.twa"
          >
            <AppIconGooglePlay />
          </AppCardButton>
        </div>
      </div>
    </LayoutPage>
  </div>
</template>

<script setup lang="ts">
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

    if (
      os.is('iOS') ||
      // iPadOS reports itself as a Mac, which only the client can tell apart
      (import.meta.client &&
        navigator.platform === 'MacIntel' &&
        navigator.maxTouchPoints > 1)
    ) {
      await navigateTo('https://apps.apple.com/us/app/vibetype/id6473071992', {
        external: true,
        replace: true,
      })
    }
  }
}

// page
const { t } = useI18n()
const title = t('title')
useHeadDefault({ title })
</script>

<i18n lang="yaml">
de:
  appStore: "@.upper:{'globalSiteName'} im App Store"
  descriptionContent: Installiere @.upper:{'globalSiteName'} jetzt als App.
  descriptionTitle: Verpasse keine Veranstaltung.
  googlePlay: "@.upper:{'globalSiteName'} in Google Play"
  title: App
en:
  appStore: "@.upper:{'globalSiteName'} on the App Store"
  descriptionContent: Install the @.upper:{'globalSiteName'} app now.
  descriptionTitle: Don't miss any events.
  googlePlay: "@.upper:{'globalSiteName'} on Google Play"
  title: App
</i18n>
