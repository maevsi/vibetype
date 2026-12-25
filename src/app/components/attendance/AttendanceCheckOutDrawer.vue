<template>
  <AppConfirmDeleteDrawer
    v-model:open="isOpen"
    :cancel-label="t('cancel')"
    :confirm-label="t('checkOut')"
    :is-pending="isPending"
    :title="t('title')"
    @confirm="emit('confirm')"
  >
    {{ t('question') }}
  </AppConfirmDeleteDrawer>
</template>

<script setup lang="ts">
defineProps<{
  isPending?: boolean
}>()

const emit = defineEmits<{ confirm: [] }>()
const isOpen = defineModel<boolean>('open', { default: false })

// template
const { t } = useI18n()
</script>

<i18n lang="yaml">
de:
  cancel: Abbrechen
  checkOut: Auschecken
  question: Du kannst dich danach nicht selbst wieder einchecken. Nur die Organisation der Veranstaltung kann dich erneut einchecken.
  title: Auschecken?
en:
  cancel: Cancel
  checkOut: Check out
  question: You won't be able to check back in yourself. Only the organizer can check you in again.
  title: Check out?
</i18n>
