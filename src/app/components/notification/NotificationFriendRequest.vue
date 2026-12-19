<template>
  <AppCard class="flex flex-wrap items-center gap-4">
    <div class="px-2">
      <AccountProfilePicture
        :account-id
        class="size-12 rounded-full"
        height="48"
        width="48"
      />
    </div>
    <i18n-t class="min-w-40 flex-1" keypath="message" tag="span">
      <template #username>
        <span class="font-bold">
          {{ `@${username}` }}
        </span>
      </template>
    </i18n-t>
    <div class="flex gap-2">
      <AppButton
        :aria-label="t('declineLabel', { username })"
        class="data-[size=small]:h-11 data-[variant=tertiary]:text-fg-2! data-[variant=tertiary]:hover:text-fg-1!"
        :disabled="isPending"
        size="small"
        variant="tertiary"
        @click="emit('decline')"
      >
        <AppIconXCircle class="size-6" />
        {{ t('decline') }}
      </AppButton>
      <AppButton
        :aria-label="t('acceptLabel', { username })"
        class="data-[size=small]:h-11"
        :disabled="isPending"
        size="small"
        variant="tertiary"
        @click="emit('accept')"
      >
        <AppIconCheckCircle class="size-6" />
        {{ t('accept') }}
      </AppButton>
    </div>
  </AppCard>
</template>

<script setup lang="ts">
const { accountId, isPending, username } = defineProps<{
  accountId: string
  isPending?: boolean
  username: string
}>()
const emit = defineEmits<{
  accept: []
  decline: []
}>()

const { t } = useI18n()
</script>

<i18n lang="yaml">
de:
  accept: Annehmen
  acceptLabel: Anfrage von {username} annehmen
  decline: Ablehnen
  declineLabel: Anfrage von {username} ablehnen
  message: '{username} möchte mit Dir befreundet sein'
en:
  accept: Accept
  acceptLabel: Accept {username}'s request
  decline: Decline
  declineLabel: Decline {username}'s request
  message: '{username} wants to be your friend'
</i18n>
