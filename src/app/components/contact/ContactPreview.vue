<template>
  <div v-if="contact" class="flex min-w-0 flex-1 gap-3">
    <div class="relative shrink-0 self-start">
      <AccountProfilePicture
        v-if="contact.accountId"
        :account-id="contact.accountId"
        :name
      />
      <AppAvatar
        v-else
        :name
        :seed="contact.rowId ?? name"
        :src="
          contact.emailAddressHash
            ? `/api/service/gravatar/${contact.emailAddressHash}?s=80`
            : undefined
        "
      />
      <GuestFeedbackIcon
        v-if="feedback"
        class="absolute right-0 bottom-0 rounded-full bg-surface"
        :feedback
        :is-override="isFeedbackOverride"
      />
    </div>
    <div class="flex min-w-0 flex-1 flex-col items-start justify-center">
      <span class="max-w-full truncate text-headline">
        {{ name }}
      </span>
      <div
        v-if="fullName || username"
        class="max-w-full truncate text-body-small text-fg-2"
      >
        <span v-if="fullName">{{ fullName }}</span>
        <span
          v-if="username"
          class="not-first:before:mx-1 not-first:before:content-['·']"
        >
          <AppLink
            v-if="isUsernameLinked"
            :to="
              localePath({
                name: 'account-view-username',
                params: { username },
              })
            "
          >
            {{ `@${username}` }}
          </AppLink>
          <template v-else>{{ `@${username}` }}</template>
        </span>
      </div>
      <div
        v-if="$slots.description"
        class="max-w-full truncate text-body-small text-fg-2"
      >
        <slot name="description" />
      </div>
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import type {
  ContactItemFragment,
  GuestItemFragment,
} from '~~/gql/generated/graphql'
import { getContactSortKey } from '~~/shared/utils/contact'

const {
  contact,
  feedback = undefined,
  isFeedbackOverride = false,
  isUsernameLinked = true,
} = defineProps<{
  contact: MakeOptional<
    Pick<
      ContactItemFragment,
      | 'accountId'
      | 'accountByAccountId'
      | 'accountByCreatedBy'
      | 'emailAddresses'
      | 'emailAddressHash'
      | 'firstName'
      | 'lastName'
      | 'nickname'
      | 'phoneNumber'
      | 'rowId'
    >,
    | 'accountId'
    | 'accountByCreatedBy'
    | 'emailAddresses'
    | 'emailAddressHash'
    | 'nickname'
    | 'phoneNumber'
    | 'rowId'
  >
  feedback?: GuestItemFragment['feedback']
  isFeedbackOverride?: boolean
  isUsernameLinked?: boolean
}>()

const localePath = useLocalePath()

// the first line shows the name the lists sort by, so a nickname moves the
// full name down instead of hiding the reason for the contact's position
// the lists sort by this key, which falls back to the primary email address,
// else the phone number, for a contact without any name
const name = computed(() => getContactSortKey(contact))
const fullName = computed(() =>
  contact.nickname
    ? [contact.firstName, contact.lastName].filter(Boolean).join(' ')
    : '',
)
// a contact named by nothing but the username shows it once
const username = computed(() => {
  const username = contact.accountByAccountId?.username

  return username && name.value !== `@${username}` ? username : undefined
})
</script>
