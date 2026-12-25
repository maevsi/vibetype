<template>
  <AppDrawer v-model="isOpen">
    <p class="pb-4 text-body text-fg-2">
      {{ reason === 'photo' ? t('photoDescription') : t('saveDescription') }}
    </p>
    <template #title>
      {{ reason === 'photo' ? t('photoTitle') : t('saveTitle') }}
    </template>
    <template #footer>
      <AppButton
        :aria-label="t('accountCreate')"
        :to="{ name: 'account-create', query }"
      >
        {{ t('accountCreate') }}
      </AppButton>
      <AppLink
        class="self-center py-2"
        is-underlined
        :to="{ name: 'session-create', query }"
      >
        {{ t('signIn') }}
      </AppLink>
    </template>
  </AppDrawer>
</template>

<script setup lang="ts">
defineProps<{
  reason: 'photo' | 'save'
}>()

const isOpen = defineModel<boolean>({ default: false })

const { t } = useI18n()
const localePath = useLocalePath()

// computations
// the form keeps its input on this device, so returning here continues where the visitor left off
const query = { to: localePath('event-create') }
</script>

<i18n lang="yaml">
de:
  accountCreate: Konto erstellen
  photoDescription: Erstelle ein kostenloses Konto oder melde Dich an, um Fotos hinzuzufügen. Deine Eingaben bleiben bis dahin auf diesem Gerät.
  photoTitle: Foto hinzufügen
  saveDescription: Erstelle ein kostenloses Konto oder melde Dich an, um sie zu speichern. Deine Eingaben bleiben bis dahin auf diesem Gerät.
  saveTitle: Speichere Deine Veranstaltung
  signIn: Ich habe bereits ein Konto
en:
  accountCreate: Create account
  photoDescription: Create a free account or sign in to add photos. Your input stays on this device.
  photoTitle: Add a photo
  saveDescription: Create a free account or sign in to save it. Your input stays on this device until then.
  saveTitle: Save your event
  signIn: I already have an account
</i18n>
