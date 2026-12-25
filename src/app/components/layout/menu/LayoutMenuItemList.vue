<template>
  <LayoutMenuItem :title="t('home')" :to="menuTargets.home">
    <AppIconHome />
  </LayoutMenuItem>
  <LayoutMenuItem :title="t('discover')" :to="menuTargets.discover">
    <AppIconSearch />
  </LayoutMenuItem>
  <!-- on small screens a black square, its touch area as tall as the tabs -->
  <AppLink
    :aria-label="t('create')"
    class="flex shrink-0 items-center justify-center max-lg:relative max-lg:mx-2.5 max-lg:size-8 max-lg:self-center max-lg:rounded-tab-create max-lg:bg-inverse max-lg:text-on-inverse max-lg:after:absolute max-lg:after:-inset-x-2.5 max-lg:after:-inset-y-3 lg:order-last lg:mt-2 lg:gap-2 lg:rounded-medium lg:bg-action-primary lg:px-4 lg:py-3 lg:text-on-action-primary lg:hover:bg-action-primary-hover"
    :is-colored="false"
    :to="localePath('event-create')"
  >
    <AppIconPlus class="max-lg:size-5" />
    <span class="text-body max-lg:hidden">{{ t('createShort') }}</span>
  </AppLink>
  <LayoutMenuItem
    v-if="menuTargets.events"
    :title="t('plans')"
    :to="menuTargets.events"
  >
    <AppIconTicket />
  </LayoutMenuItem>
  <LayoutMenuItem
    v-if="menuTargets.settings"
    :title="t('settings')"
    :to="menuTargets.settings"
  >
    <AppIconSettings />
  </LayoutMenuItem>
  <LayoutMenuItem
    :title="store.signedInUsername ? t('account') : t('signIn')"
    :to="menuTargets.account"
  >
    <AccountProfilePicture
      v-if="store.signedInAccountId"
      :account-id="store.signedInAccountId"
      class="size-6 rounded-full group-aria-[current=page]:outline-2 group-aria-[current=page]:outline-offset-2 group-aria-[current=page]:outline-fg-1"
      height="24"
      width="24"
    />
    <AppIconAccount v-else />
  </LayoutMenuItem>
</template>

<script setup lang="ts">
const store = useStore()
const { t } = useI18n()
const localePath = useLocalePath()
const menuTargets = useMenuTargets()
</script>

<i18n lang="yaml">
de:
  account: Profil
  create: Veranstaltung erstellen
  createShort: Erstellen
  discover: Entdecken
  home: Start
  plans: Pläne
  settings: Einstellungen
  signIn: Anmelden
en:
  account: Profile
  create: Create event
  createShort: Create
  discover: Discover
  home: Home
  plans: Plans
  settings: Settings
  signIn: Sign in
</i18n>
