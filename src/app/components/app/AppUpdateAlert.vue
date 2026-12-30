<template>
  <SkewNotification v-slot="{ isAppOutdated, reload }">
    <AppAlert
      v-if="isAppOutdated || $pwa?.needRefresh"
      class="shrink-0 rounded-none"
      role="status"
    >
      {{ t('updateAvailable') }}
      <template v-if="hasUnsavedChanges">
        {{ t('updateUnsavedChanges') }}
      </template>
      <AppButton
        :aria-label="t('updateReload')"
        class="mt-1 -mb-3 flex min-h-11 w-fit text-body-small-emphasized text-fg-1 underline decoration-border underline-offset-3"
        :loading="isReloading"
        size="none"
        variant="ghost"
        @click="update(reload)"
      >
        {{ t('updateReload') }}
      </AppButton>
    </AppAlert>
  </SkewNotification>
</template>

<script setup lang="ts">
const { $pwa } = useNuxtApp()
const { t } = useI18n()
const hasUnsavedChanges = useHasUnsavedChanges()

// only a failure resets the state, as success ends in a page reload
const isReloading = ref(false)
const update = async (reload: () => void) => {
  isReloading.value = true

  try {
    // a page the worker does not control, like one opened by a hard reload while another tab keeps the new worker waiting, never receives `controllerchange`, on which both reload paths below wait
    const isControlled = !!navigator.serviceWorker?.controller

    if ($pwa?.needRefresh && isControlled)
      return await $pwa.updateServiceWorker()

    // a plain reload while the new release's service worker still installs leaves it waiting, which prompts a second time after the reload
    const registration = await navigator.serviceWorker?.getRegistration()
    await registration?.update().catch(() => undefined)
    await waitForInstall(registration?.installing)

    if (registration?.waiting && isControlled) {
      navigator.serviceWorker.addEventListener('controllerchange', reload, {
        once: true,
      })
      registration.waiting.postMessage({ type: 'SKIP_WAITING' })
    } else {
      registration?.waiting?.postMessage({ type: 'SKIP_WAITING' })
      reload()
    }
  } catch (error) {
    isReloading.value = false
    throw error
  }
}

const waitForInstall = (worker?: ServiceWorker | null) =>
  new Promise<void>((resolve) => {
    if (worker?.state !== 'installing') return resolve()

    worker.addEventListener('statechange', () => {
      if (worker.state !== 'installing') resolve()
    })
  })

// the browser looks for a new service worker on page loads only, so without this a reload for the new release would be followed by a second prompt for its service worker
useSkewProtection().onAppOutdated(async () => {
  await (await navigator.serviceWorker?.getRegistration())?.update()
})
</script>

<i18n lang="yaml">
de:
  updateAvailable: Lade neu, um die neuesten Verbesserungen von @.upper:{'globalSiteName'} zu erhalten.
  updateReload: Seite neu laden
  updateUnsavedChanges: Nicht Gespeichertes geht dabei verloren.
en:
  updateAvailable: Refresh to get the latest improvements to @.upper:{'globalSiteName'}.
  updateReload: Refresh page
  updateUnsavedChanges: Anything you haven't saved will be lost.
</i18n>
