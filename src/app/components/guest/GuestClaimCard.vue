<template>
  <AppCard
    v-if="isVisible"
    :aria-labelledby="templateIdTitle"
    class="flex flex-col items-stretch gap-4"
    role="region"
  >
    <div class="flex items-start gap-3">
      <div
        aria-hidden="true"
        class="flex size-12 shrink-0 items-center justify-center rounded-large border border-line bg-surface"
      >
        <AppIconLogo class="size-8" />
      </div>
      <div class="flex min-w-0 flex-1 flex-col gap-1">
        <h2 :id="templateIdTitle" class="m-0 text-heading-medium">
          {{ t('title') }}
        </h2>
        <p class="m-0 text-body-small text-fg-2">
          {{
            isAppOffered
              ? t('textApp')
              : hasAccount
                ? t('textSignIn')
                : t('text')
          }}
        </p>
      </div>
    </div>
    <!-- the app offer stays, as installing it is the way to keep the invitation on mobile -->
    <div :class="isAppOffered ? 'flex' : 'grid grid-cols-2 gap-2'">
      <AppButton
        v-if="!isAppOffered"
        :aria-label="t('dismiss')"
        class="data-[variant=secondary]:bg-surface"
        size="small"
        variant="secondary"
        @click="isDismissed = true"
      >
        {{ t('dismiss') }}
      </AppButton>
      <AppButton
        v-if="isAppOffered"
        :aria-label="t('app')"
        class="w-full"
        size="small"
        :to="localePath('docs-app')"
      >
        {{ t('app') }}
      </AppButton>
      <AppButton
        v-else
        :aria-label="hasAccount ? t('signIn') : t('signUp')"
        size="small"
        :to="
          localePath({
            name: hasAccount ? 'session-create' : 'account-create',
            query: { to: route.fullPath },
          })
        "
      >
        {{ hasAccount ? t('signIn') : t('signUp') }}
      </AppButton>
    </div>
  </AppCard>
</template>

<script setup lang="ts">
import { useLocalStorage, useMounted } from '@vueuse/core'
import { UAParser } from 'ua-parser-js'

// the session already holds the guest's claim, so signing up or in from here
// links the invitation's contact to the account (`guest_claim_contact_link`)
const { guestId, hasAccount = false } = defineProps<{
  guestId: string
  hasAccount?: boolean
}>()

const { isApp } = usePlatform()
const { t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const templateIdTitle = useId()

// per invitation, so a later invitation may ask once more; without storage the
// dismissal lasts until reload
const isDismissed = useLocalStorage(
  `${SITE_NAME}-guest-claim-dismissed-${guestId}`,
  false,
)
// the server can't know about the dismissal, so the card only renders after
// mount instead of flashing for guests who dismissed it
const isMounted = useMounted()
const isVisible = computed(
  () => isMounted.value && (isAppOffered.value || !isDismissed.value),
)
// mobile browsers get the app instead, detected like `docs-app` detects them,
// so it redirects to the matching store; desktop browsers keep the account.
// reads `navigator` only once mounted, which the card waits for anyway
const isAppOffered = computed(() => {
  if (isApp || !isMounted.value) return false

  const { os } = UAParser(navigator.userAgent)

  return os.is('Android') || getIsIos(navigator)
})
</script>

<i18n lang="yaml">
de:
  app: App holen
  dismiss: Jetzt nicht
  signIn: Anmelden
  signUp: Kostenloses Konto
  text: Mit einem kostenlosen Konto findest Du alle Deine Einladungen an einem Ort, auf jedem Gerät.
  textApp: In der @.upper:{'globalSiteName'}-App findest Du alle Deine Einladungen an einem Ort.
  textSignIn: Melde Dich an, um diese Einladung bei Deinen anderen zu speichern, auf jedem Gerät.
  title: Behalte diese Einladung
en:
  app: Get the app
  dismiss: Not now
  signIn: Sign in
  signUp: Free account
  text: With a free account, all your invitations are in one place, on every device.
  textApp: In the @.upper:{'globalSiteName'} app, all your invitations are in one place.
  textSignIn: Sign in to keep this invitation with your others, on every device.
  title: Keep this invitation
</i18n>
