<template>
  <div
    class="relative isolate flex items-center gap-3 rounded-medium bg-surface-raised p-3 has-focus-visible:focus-ring"
  >
    <AccountProfilePicture
      :account-id="account.rowId"
      class="size-15 rounded-full"
      height="60"
      width="60"
    />

    <AppButton
      :aria-label="t('link', { username: account.username })"
      class="block focus-visible:ring-0"
      size="none"
      :to="
        localePath({
          name: 'account-view-username',
          params: { username: account.username },
        })
      "
      variant="ghost"
    >
      <span class="absolute inset-0 z-10" />
      <span class="flex flex-col">
        <span class="text-heading-medium text-balance">
          {{
            account.displayName || t('username', { username: account.username })
          }}
        </span>
        <span v-if="account.displayName" class="text-body-small text-fg-2">
          {{ t('username', { username: account.username }) }}
        </span>
      </span>
    </AppButton>
  </div>
</template>

<script setup lang="ts">
// compiler
const { account } = defineProps<{
  account: {
    displayName?: string | null
    rowId: string
    username: string
  }
}>()

// template
const localePath = useLocalePath()
const { t } = useI18n()
</script>

<i18n lang="yaml">
de:
  link: Zum Profil von ${username}
  username: "{'@'}{username}"
en:
  link: View {username}'s profile
  username: "{'@'}{username}"
</i18n>
