<template>
  <AppError
    v-if="!account"
    :error="{ data: { vibetype: t('errorAccountMissing') }, status: 404 }"
  />
  <div v-else class="flex flex-1 flex-col">
    <LayoutTopBar>{{ title }}</LayoutTopBar>
    <LayoutPage>
      <div class="flex flex-col gap-3">
        <div class="flex flex-col gap-2">
          <span class="text-headline">{{ t('profilePicture') }}</span>
          <div class="relative size-42 self-start">
            <AccountProfilePicture
              :account-id="account.rowId"
              class="size-full overflow-hidden rounded-medium"
              height="168"
              width="168"
            />
            <button
              :aria-label="t('replace')"
              class="group absolute inset-0 rounded-medium"
              :title="t('replace')"
              type="button"
              @click="isUploadPickerOpen = true"
            >
              <span
                class="absolute right-2 bottom-2 flex size-10 items-center justify-center rounded-full bg-action-primary text-on-action-primary group-hover:bg-action-primary-hover"
              >
                <AppIconCamera aria-hidden="true" />
              </span>
            </button>
            <button
              v-if="account.profilePictureByAccountId?.rowId"
              :aria-label="t('remove')"
              class="absolute -top-2 -right-2 flex size-8 items-center justify-center rounded-full bg-fg-1 text-surface"
              :title="t('remove')"
              type="button"
              @click="openProfilePictureRemoveDrawer"
            >
              <AppIconClose aria-hidden="true" />
            </button>
          </div>
          <span class="text-body text-fg-2">{{
            t('usernameHandle', { username: account.username })
          }}</span>
          <UploadPicker
            v-model="isUploadPickerOpen"
            :aspect-ratio="1"
            :hint="t('pickerHint')"
            :title="t('pickerTitle')"
            @select="onProfilePictureSelect"
          />
          <AccountProfilePictureRemoveDrawer
            v-if="account?.profilePictureByAccountId?.rowId"
            v-model:open="isProfilePictureRemoveDrawerOpen"
            :profile-picture-row-id="account.profilePictureByAccountId.rowId"
          />
        </div>
        <form class="flex flex-col gap-4" @submit.prevent="save">
          <Field>
            <FieldLabel for="displayName">
              {{ t('displayName') }}
            </FieldLabel>
            <Input
              id="displayName"
              v-model="displayName"
              :maxlength="displayNameLengthMaximum"
              name="displayName"
              :placeholder="t('displayNamePlaceholder')"
              type="text"
            />
            <AppButton
              v-if="!displayName.trim() && contactNameSuggestion"
              :aria-label="
                t('displayNameUseContact', { name: contactNameSuggestion })
              "
              class="self-start"
              type="button"
              variant="secondary"
              @click="displayName = contactNameSuggestion"
            >
              <span class="text-caption">{{
                t('displayNameUseContact', { name: contactNameSuggestion })
              }}</span>
            </AppButton>
          </Field>
          <Field>
            <FieldLabel for="description">
              {{ t('about') }}
            </FieldLabel>
            <Textarea
              id="description"
              v-model="description"
              :maxlength="descriptionLengthMaximum"
              name="description"
              :placeholder="t('aboutPlaceholder')"
            />
          </Field>
          <AppFieldReveal
            focus-id="imprintUrl"
            :is-filled="!!imprintUrl"
            :label="t('imprintAdd')"
            @remove="imprintUrl = ''"
          >
            <template #default="{ remove }">
              <Field>
                <FieldLabel for="imprintUrl">{{ t('imprint') }}</FieldLabel>
                <div class="flex items-center gap-2">
                  <Input
                    id="imprintUrl"
                    v-model="imprintUrl"
                    :aria-invalid="isImprintUrlInvalid || undefined"
                    :maxlength="VALIDATION_URL_LENGTH_MAXIMUM"
                    name="imprintUrl"
                    :placeholder="t('globalPlaceholderUrl')"
                    type="url"
                  />
                  <AppFieldRemove :label="t('imprintRemove')" @click="remove" />
                </div>
                <FieldError
                  v-if="isImprintUrlInvalid"
                  :errors="[{ message: t('imprintInvalid') }]"
                />
              </Field>
            </template>
          </AppFieldReveal>
          <div
            class="flex items-start gap-4 rounded-medium bg-surface-raised p-4"
          >
            <div class="flex min-w-0 flex-1 flex-col gap-1">
              <label class="text-body font-semibold" :for="templateIdSwitch">
                {{ t('discoverableTitle') }}
              </label>
              <p :id="templateIdDescription" class="text-caption text-fg-2">
                {{ t('discoverableDescription') }}
              </p>
            </div>
            <Switch
              :id="templateIdSwitch"
              v-model="isDiscoverable"
              :aria-describedby="templateIdDescription"
            />
          </div>
          <AppButton
            :aria-label="t('save')"
            :disabled="!isDirty || isImprintUrlInvalid"
            :loading="updateAccountByRowIdMutation.fetching.value"
            type="submit"
          >
            <span class="text-headline">{{ t('save') }}</span>
          </AppButton>
          <p class="text-center text-caption text-fg-2">
            {{ t('globalModerationNotice') }}
          </p>
        </form>
        <AppSeparator />
        <AppCardButton
          class="border-action-warning bg-warning-tint text-fg-1"
          :title="t('resetPassword')"
          :to="
            localePath({
              name: 'account-password-reset-request',
            })
          "
        >
          <AppIconVerifiedUser />
          <template #iconSecondary>
            <AppIconRestartAlt />
          </template>
        </AppCardButton>
        <AppButton
          :aria-label="t('deleteAccount')"
          variant="tertiary-critical"
          @click="openDeleteDrawer"
        >
          {{ t('deleteAccount') }}
        </AppButton>
        <AccountDeleteDrawer v-model:is-open="isDeleteDrawerOpen" />
      </div>
    </LayoutPage>
  </div>
</template>

<script setup lang="ts">
import { useMutation } from '@urql/vue'

import { graphql } from '~~/gql/generated'

// page
const { t } = useI18n()
const title = t('title')
useHeadDefault({ title })

// validation
await useSignInRequired()
const route = useRoute()
const store = useStore()
const { createA11yError } = useA11yError()
if (
  store.signedInUsername &&
  route.params.username !== store.signedInUsername
) {
  throw createA11yError({
    status: 403,
  })
}

// api data
const query = useApiQuery({
  query: graphql(`
    query AccountEdit($accountId: UUID, $username: String!) {
      accountByUsername(username: $username) {
        description
        displayName
        id
        imprintUrl
        isDiscoverable
        profilePictureByAccountId {
          id
          rowId
          uploadByUploadId {
            id
            rowId
            storageKey
          }
        }
        rowId
        username
      }
      allContacts(
        condition: { accountId: $accountId, createdBy: $accountId }
        first: 1
      ) {
        nodes {
          firstName
          id
          lastName
        }
      }
    }
  `),
  variables: {
    accountId: store.signedInAccountId,
    username: route.params.username,
  },
})
const api = await useApiData([query])
const executeUrqlRequest = useExecuteUrqlRequest()
const account = computed(() => api.value.data.accountByUsername)

// profile picture
const isUploadPickerOpen = ref(false)
const profilePictureSetMutation = useMutation(
  graphql(`
    mutation ProfilePictureSetFromPicker($input: ProfilePictureSetInput!) {
      profilePictureSet(input: $input) {
        clientMutationId
      }
    }
  `),
)
const onProfilePictureSelect = async ({ rowId }: { rowId: string }) => {
  const result = await executeUrqlRequest({
    errorMessageI18n: t('errorProfilePictureSet'),
    request: profilePictureSetMutation.executeMutation({
      input: { uploadId: rowId },
    }),
  })

  if (!result) return

  query.executeQuery({ requestPolicy: 'network-only' })
  toast.success(t('profilePictureSaved'))
}
const isProfilePictureRemoveDrawerOpen = ref(false)
const openProfilePictureRemoveDrawer = () => {
  isProfilePictureRemoveDrawerOpen.value = true
}

// display name, description and imprint
const displayNameLengthMaximum = 100
const descriptionLengthMaximum = 500

const updateAccountByRowIdMutation = useMutation(
  graphql(`
    mutation UpdateAccountByRowId($input: UpdateAccountByRowIdInput!) {
      updateAccountByRowId(input: $input) {
        account {
          description
          displayName
          id
          imprintUrl
          isDiscoverable
          rowId
        }
      }
    }
  `),
)

// the own contact's name is offered as a button while no display name is set
const contactNameSuggestion = computed(() => {
  const contact = api.value.data.allContacts?.nodes[0]

  return `${contact?.firstName ?? ''} ${contact?.lastName ?? ''}`.trim()
})
const displayName = ref(account.value?.displayName?.trim() ?? '')
const description = ref(account.value?.description?.trim() ?? '')
const imprintUrl = ref(account.value?.imprintUrl?.trim() ?? '')
const isDiscoverable = ref(account.value?.isDiscoverable ?? false)
const isDirty = computed(
  () =>
    displayName.value.trim() !== (account.value?.displayName?.trim() ?? '') ||
    description.value.trim() !== (account.value?.description?.trim() ?? '') ||
    imprintUrl.value.trim() !== (account.value?.imprintUrl?.trim() ?? '') ||
    isDiscoverable.value !== (account.value?.isDiscoverable ?? false),
)
const isImprintUrlInvalid = computed(
  () =>
    !SCHEMA_URL_HTTPS_OPTIONAL.safeParse(imprintUrl.value.trim()).success ||
    /\s/.test(imprintUrl.value.trim()),
)
useLeaveConfirmation(isDirty)

const save = async () => {
  if (!account.value || !isDirty.value || isImprintUrlInvalid.value) return

  const result = await executeUrqlRequest({
    errorMessageI18n: t('errorUpdate'),
    request: updateAccountByRowIdMutation.executeMutation({
      input: {
        rowId: account.value.rowId,
        accountPatch: {
          description: description.value.trim(),
          displayName: displayName.value.trim() || null,
          // the database rejects an empty string, so clearing the field stores no imprint
          imprintUrl: imprintUrl.value.trim() || null,
          isDiscoverable: isDiscoverable.value,
        },
      },
    }),
  })

  if (result) toast.success(t('saved'))
}

// account
const isDeleteDrawerOpen = ref<boolean>()
const openDeleteDrawer = () => {
  isDeleteDrawerOpen.value = true
}

// template
const localePath = useLocalePath()
const templateIdDescription = useId()
const templateIdSwitch = useId()
</script>

<i18n lang="yaml">
de:
  about: Über Dich
  aboutPlaceholder: Erzähl ein wenig von Dir! Was inspiriert Dich, was machst Du gern, oder verrate einfach eine lustige Tatsache.
  deleteAccount: Konto löschen
  displayName: Anzeigename
  displayNamePlaceholder: Wie sollen andere dich nennen?
  displayNameUseContact: „{name}“ verwenden
  discoverableDescription: Lässt Besuchende ohne Anmeldung Dein Profil in der Personensuche finden und Suchmaschinen es aufführen. Angemeldete finden Dich immer über Deinen Nutzernamen.
  discoverableTitle: Ohne Anmeldung auffindbar
  errorAccountMissing: Dieses Konto existiert nicht. Es wurde möglicherweise gelöscht oder der Nutzername hat sich geändert.
  errorProfilePictureSet: Beim Speichern des Profilbildes ist ein Problem aufgetreten
  errorUpdate: Beim Speichern des Profils ist ein Problem aufgetreten
  imprint: Impressum
  imprintAdd: Impressum hinzufügen
  imprintInvalid: Gib einen Link an, der mit https:// beginnt und keine Leerzeichen enthält.
  imprintRemove: Impressum entfernen
  pickerHint: Wähle ein Bild aus Deinen Dateien oder lade ein neues hoch. Danach schneidest Du es quadratisch zu.
  pickerTitle: Wähle ein Profilbild
  profilePicture: Profilbild
  profilePictureSaved: Profilbild gespeichert
  remove: Profilbild entfernen
  replace: Profilbild ändern
  resetPassword: Passwort zurücksetzen
  save: Profil speichern
  saved: Profil gespeichert
  title: Mein Profil
  usernameHandle: "{'@'}{username}"
en:
  about: About you
  aboutPlaceholder: Share a bit about yourself! What inspires you, what you love doing, or just a fun fact.
  deleteAccount: Delete Account
  displayName: Display name
  displayNamePlaceholder: What should others call you?
  displayNameUseContact: Use “{name}”
  discoverableDescription: Lets signed-out visitors find your profile in the people search and search engines list it. Signed-in people can always find you by your username.
  discoverableTitle: Findable without signing in
  errorAccountMissing: This account doesn't exist. It may have been deleted, or the username changed.
  errorProfilePictureSet: There was a problem saving the profile picture
  errorUpdate: There was a problem saving the profile
  imprint: Imprint
  imprintAdd: Add imprint
  imprintInvalid: Enter a link that starts with https:// and contains no spaces.
  imprintRemove: Remove imprint
  pickerHint: Choose an image from your files or upload a new one. You then crop it to a square.
  pickerTitle: Select a profile picture
  profilePicture: Profile picture
  profilePictureSaved: Profile picture saved
  remove: Remove profile picture
  replace: Change profile picture
  resetPassword: Reset Password
  save: Save profile
  saved: Profile saved
  title: My Profile
  usernameHandle: "{'@'}{username}"
</i18n>
