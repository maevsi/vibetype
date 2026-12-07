<template>
  <div v-if="event" class="flex min-h-0 flex-1 flex-col">
    <form
      class="flex min-h-0 flex-1 flex-col gap-4"
      novalidate
      @submit.prevent="form.handleSubmit"
    >
      <Field>
        <FieldLabel for="input-contact-id">
          {{ t('contactBookSearch') }}
        </FieldLabel>
        <FieldContent>
          <div class="relative">
            <AppIconMagnifyingGlass
              class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="input-contact-id"
              v-model="searchString"
              class="pl-9"
              :placeholder="t('placeholderContact')"
              type="text"
            />
          </div>
        </FieldContent>
        <FieldDescription>
          {{ t('contactBookSearchDescription') }}
        </FieldDescription>
      </Field>
      <ContactGroupFilter
        v-model:excluded="groupIdsExcluded"
        v-model:included="groupIdsIncluded"
        :groups="contactGroups"
      />
      <form.Field v-slot="{ field }" name="contactIds">
        <FieldError
          v-if="isFieldInvalid(field)"
          :errors="field.state.meta.errors"
        />
        <div
          v-if="contacts"
          class="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto"
        >
          <AppLoaderProgress
            v-if="!isComplete"
            :count="contacts.length"
            :total="apiData.data.allContacts?.totalCount ?? 0"
          />
          <AppButton
            v-if="contactCreationCandidate"
            :aria-label="t('contactCreate')"
            class="flex w-full shrink-0 items-center gap-4 rounded-small border-2 border-dashed border-line px-4 py-2"
            :loading="createContactMutation.fetching.value"
            size="none"
            type="button"
            variant="ghost"
            @click="contactCreate()"
          >
            <AccountProfilePicture
              v-if="contactCreationCandidate.accountId"
              :account-id="contactCreationCandidate.accountId"
              class="size-12 rounded-full"
              height="48"
              width="48"
            />
            <ContactAvatar
              v-else
              class="size-12 rounded-full"
              :email-address="contactCreationCandidate.emailAddress"
              size="48"
            />
            <div class="flex min-w-0 flex-col items-start">
              <span class="truncate font-medium">
                {{
                  contactCreationCandidate.emailAddress ||
                  `@${contactCreationCandidate.username}`
                }}
              </span>
              <span class="text-fg-2">
                {{ t('contactCreate') }}
              </span>
            </div>
            <AppIconPlus class="ml-auto shrink-0" />
          </AppButton>
          <template v-if="isComplete">
            <AppCheckboxGroup
              :aria-label="t('contactsSelect')"
              class="shrink-0"
              :model-value="field.state.value"
              variant="card"
              @update:model-value="
                (values) => field.handleChange(values.map(String))
              "
            >
              <AppCheckboxGroupItem
                v-for="contact in contactsSelectable"
                :key="contact.rowId"
                :value="contact.rowId"
              >
                <ContactPreview :contact :is-username-linked="false" />
              </AppCheckboxGroupItem>
            </AppCheckboxGroup>
            <template v-if="contactsInvited.length">
              <p
                v-if="!contactsSelectable.length"
                class="text-body-small text-fg-2"
              >
                {{ t('contactsAllInvited') }}
              </p>
              <Collapsible
                v-model:open="isInvitedOpen"
                class="flex shrink-0 flex-col gap-2"
              >
                <CollapsibleTrigger as-child>
                  <button
                    class="flex w-full items-center justify-between gap-4 text-start"
                    type="button"
                  >
                    <span class="text-body-small text-fg-2">
                      {{ t('contactsInvited', contactsInvited.length) }}
                    </span>
                    <AppIconChevronDown
                      aria-hidden="true"
                      :class="
                        cn(
                          'shrink-0 motion-safe:transition-transform',
                          isInvitedOpen && 'rotate-180',
                        )
                      "
                    />
                  </button>
                </CollapsibleTrigger>
                <CollapsibleContent class="flex flex-col gap-2">
                  <div
                    v-for="contact in contactsInvited"
                    :key="contact.rowId"
                    class="flex items-center justify-between gap-4"
                  >
                    <ContactPreview :contact :is-username-linked="false" />
                    <span class="shrink-0 text-body-small text-fg-2">
                      {{ t('invited') }}
                    </span>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </template>
          </template>
        </div>
      </form.Field>
      <AppFeature feature="account-management">
        <div class="flex flex-col items-center">
          <AppButton
            :aria-label="t('contactsAdd')"
            class="px-4 py-2 font-medium whitespace-nowrap"
            size="none"
            :to="localePath('contact')"
            variant="ghost"
          >
            {{ t('contactsAdd') }}
            <template #suffix>
              <AppIconArrowRight />
            </template>
          </AppButton>
        </div>
      </AppFeature>
      <div class="flex flex-col items-center">
        <AppButton
          :aria-label="submitLabel"
          class="w-full"
          :loading="createGuestsMutation.fetching.value"
          type="submit"
        >
          {{ submitLabel }}
        </AppButton>
      </div>
      <AppAlert v-if="errorMessages?.length" variant="error">
        <AppSpanList :span="errorMessages" />
      </AppAlert>
    </form>
  </div>
</template>

<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'
import { useMutation, useQuery } from '@urql/vue'
import { refDebounced } from '@vueuse/core'
import { z } from 'zod'

import { cn } from '@/utils/shadcn'

import { graphql } from '~~/gql/generated'
import type {
  AllContactsQueryVariables,
  ContactItemFragment,
  EventItemFragment,
} from '~~/gql/generated/graphql'
import {
  getContactCreationCandidate,
  getContactItem,
  getContactSearchText,
  getContactsSorted,
  isSearchTextMatch,
} from '~~/shared/utils/contact'
import { getContactsByGroupFilter } from '~~/shared/utils/contactGroup'

const { event, guestContactIdsExisting = undefined } = defineProps<{
  event: Pick<EventItemFragment, 'rowId'>
  guestContactIdsExisting?: string[]
}>()

const emit = defineEmits<{
  submitSuccess: []
}>()

const store = useStore()
const localePath = useLocalePath()
const { t } = useI18n()

// data
const after = ref<string | null>()
const groupIdsExcluded = ref<string[]>([])
const groupIdsIncluded = ref<string[]>([])
const searchString = ref('')
const searchStringDebounced = refDebounced(searchString, 300)
const searchStringTrimmed = computed(() => searchStringDebounced.value.trim())
const emailAddressSearched = computed(() =>
  SCHEMA_EMAIL_ADDRESS_REQUIRED.safeParse(searchStringTrimmed.value).success
    ? searchStringTrimmed.value
    : undefined,
)
const usernameSearched = computed(() =>
  SCHEMA_USERNAME_REQUIRED.safeParse(searchStringTrimmed.value).success
    ? searchStringTrimmed.value
    : undefined,
)

// api data
const { contactGroups, query: allContactGroupsQuery } = useContactGroupsQuery()
const allContactsQuery = useApiQuery({
  query: graphql(`
    query AllContacts($after: Cursor, $createdBy: UUID, $first: Int!) {
      allContacts(
        after: $after
        condition: { createdBy: $createdBy }
        first: $first
        orderBy: [PRIMARY_KEY_ASC]
      ) {
        nodes {
          ...ContactItem
          contactGroupMembersByContactId {
            nodes {
              contactGroupId
            }
          }
        }
        pageInfo {
          hasNextPage
          endCursor
        }
        totalCount
      }
    }
  `),
  variables: computed<AllContactsQueryVariables>(() => ({
    after: after.value,
    createdBy: store.signedInAccountId,
    first: ITEMS_PER_PAGE_COMPLETE,
  })),
})
const accountByUsernameSearchQuery = useQuery({
  query: accountByUsernameQuery,
  pause: computed(() => !usernameSearched.value),
  variables: computed(() => ({ username: usernameSearched.value || '' })),
})
// Declared here rather than among the other computations because the query below reads it while it is being set up.
const accountSearched = computed(() => {
  const username = usernameSearched.value

  // Results of an outdated search must not be shown for the current one.
  if (
    !username ||
    accountByUsernameSearchQuery.operation.value?.variables.username !==
      username
  ) {
    return undefined
  }

  return accountByUsernameSearchQuery.data.value?.accountByUsername
})
const createContactMutation = useMutation(
  graphql(`
    mutation CreateGuestContact($input: CreateContactInput!) {
      createContact(input: $input) {
        contact {
          ...ContactItem
        }
      }
    }
  `),
)
const createGuestsMutation = useMutation(
  graphql(`
    mutation CreateGuests($createGuestsInput: CreateGuestsInput!) {
      createGuests(input: $createGuestsInput) {
        result {
          contactId
          eventByEventId {
            guestCount
            id
          }
          id
          rowId
        }
      }
    }
  `),
)
const apiData = await useApiData([
  allContactGroupsQuery,
  allContactsQuery,
  createContactMutation,
  createGuestsMutation,
])
const contacts = computed(
  () =>
    apiData.value.data.allContacts?.nodes
      .map((x) => getContactItem(x))
      .filter(isNeitherNullNorUndefined) || [],
)
const groupIdsByContactId = computed(() => {
  const groupIds = new Map<string, string[]>()

  for (const node of apiData.value.data.allContacts?.nodes ?? []) {
    const contact = getContactItem(node)

    if (contact)
      groupIds.set(
        contact.rowId,
        node.contactGroupMembersByContactId.nodes.map(
          ({ contactGroupId }) => contactGroupId,
        ),
      )
  }

  return groupIds
})
// Contacts without a name sort to the very end of the contact book, far beyond the loaded page, so the ones this form is about are kept at hand separately.
const contactsPinned = ref<ContactItemFragment[]>([])

// form
const formSchema = z.object({
  contactIds: z.array(z.string()).min(1),
})

const form = useForm({
  defaultValues: {
    contactIds: [] as string[],
  },
  validators: {
    onSubmit: formSchema,
  },
  onSubmit: async ({ value }) => {
    const successIds: string[] = []

    try {
      const result = await createGuestsMutation.executeMutation({
        createGuestsInput: {
          contactIds: value.contactIds,
          eventId: event.rowId,
        },
      })

      const guestsCreated = getResultData(result)?.createGuests?.result

      if (!guestsCreated) {
        throw new Error('No data!')
      }

      successIds.push(...value.contactIds)
    } catch (error) {
      console.error(error)
      return
    } finally {
      if (successIds.length) {
        const currentIds = form.getFieldValue('contactIds')
        form.setFieldValue(
          'contactIds',
          currentIds.filter((id) => !successIds.includes(id)),
        )
      }
    }

    toast.success(t('guestCreateSuccess', value.contactIds.length))
    emit('submitSuccess')
  },
  onSubmitInvalid: focusFieldInvalid,
})

useFormLeaveConfirmation(form)

// methods
const contactCreate = async () => {
  const candidate = contactCreationCandidate.value

  if (!candidate || !store.signedInAccountId) return

  const result = await createContactMutation.executeMutation({
    input: {
      contact: {
        accountId: candidate.accountId || null,
        createdBy: store.signedInAccountId,
        emailAddresses: candidate.emailAddress
          ? [candidate.emailAddress]
          : null,
      },
    },
  })
  const contactCreated = getContactItem(
    getResultData(result)?.createContact?.contact,
  )

  if (!contactCreated) return

  form.setFieldValue('contactIds', [
    ...form.getFieldValue('contactIds'),
    contactCreated.rowId,
  ])
  contactsPinned.value = [...contactsPinned.value, contactCreated]
}

// computations
const isContactBookComplete = computed(
  () =>
    !allContactsQuery.fetching.value &&
    !apiData.value.data.allContacts?.pageInfo.hasNextPage,
)
const contactsShown = computed(() => {
  const contactsPinnedIds = new Set(
    contactsPinned.value.map((contact) => contact.rowId),
  )

  return getContactsSorted([
    ...contactsPinned.value,
    ...contacts.value.filter(
      (contact) => !contactsPinnedIds.has(contact.rowId),
    ),
  ])
})
// the search text is built once per data change instead of once per keystroke
const contactsIndexed = computed(() => {
  const contactsInGroups = getContactsByGroupFilter({
    contacts: contactsShown.value,
    groupIdsByContactId: groupIdsByContactId.value,
    groupIdsExcluded: groupIdsExcluded.value,
    groupIdsIncluded: groupIdsIncluded.value,
  })

  return contactsInGroups.map((contact) => ({
    contact,
    searchText: getContactSearchText(contact),
  }))
})
const contactsFiltered = computed(() =>
  searchStringTrimmed.value
    ? contactsIndexed.value
        .filter(({ searchText }) =>
          isSearchTextMatch(searchText, searchStringTrimmed.value),
        )
        .map(({ contact }) => contact)
    : contactsIndexed.value.map(({ contact }) => contact),
)

const contactsSelectable = computed(() =>
  contactsFiltered.value.filter(
    ({ rowId }) => !guestContactIdsExisting?.includes(rowId),
  ),
)
const contactsInvited = computed(() =>
  contactsFiltered.value.filter(({ rowId }) =>
    guestContactIdsExisting?.includes(rowId),
  ),
)
const isInvitedOpen = ref(false)

const contactCreationCandidate = computed(() =>
  // Offering to create a contact before the whole book is known would suggest a duplicate of a contact that is still being loaded.
  isContactBookComplete.value
    ? getContactCreationCandidate({
        accountId: accountSearched.value?.rowId,
        contacts: contactsShown.value,
        emailAddress: emailAddressSearched.value,
        username: usernameSearched.value,
      })
    : undefined,
)
const contactIdsSelectedCount = form.useStore(
  (state) => state.values.contactIds.length,
)
const submitLabel = computed(() => t('select', contactIdsSelectedCount.value))
const errorMessages = computed(() =>
  apiData.value.errors
    ? getCombinedErrorMessages(apiData.value.errors, {
        postgres23505: t('contactExisting'),
      })
    : undefined,
)

// lifecycle
// Searching for someone already invited must show them as invited instead of showing nothing.
watch(searchStringTrimmed, (value) => {
  if (value && contactsInvited.value.length) isInvitedOpen.value = true
})
// Sorting and searching happen in the client, which needs every page to be complete.
const isComplete = usePagesAll(
  after,
  () => apiData.value.data.allContacts?.pageInfo,
)
</script>

<i18n lang="yaml">
de:
  contactBookSearch: Kontaktbuch durchsuchen
  contactBookSearchDescription: Gib einen Nutzernamen oder eine E-Mail-Adresse ein, um eine Person hinzuzufügen, die noch nicht in Deinem Kontaktbuch steht.
  contactCreate: Zum Kontaktbuch hinzufügen
  contactExisting: Ein Kontakt für dieses Konto existiert bereits!
  contactsAdd: Zu meinem Kontaktbuch
  contactsAllInvited: Alle hier sind bereits eingeladen.
  contactsInvited: '{count} bereits eingeladen'
  contactsSelect: Kontakte auswählen
  guestCreateSuccess: Gast hinzugefügt | {n} Gäste hinzugefügt
  invited: Eingeladen
  placeholderContact: Max Mustermann
  select: Zur Gästeliste hinzufügen | Eine Person zur Gästeliste hinzufügen | {count} Personen zur Gästeliste hinzufügen
en:
  contactBookSearch: Search your contact book
  contactBookSearchDescription: Enter a username or an email address to add someone who is not in your contact book yet.
  contactCreate: Add to contact book
  contactExisting: A contact for this account already exists!
  contactsAdd: To my contact book
  contactsAllInvited: Everyone here is already invited.
  contactsInvited: '{count} already invited'
  contactsSelect: Select contacts
  guestCreateSuccess: Guest added | {n} guests added
  invited: Invited
  placeholderContact: John Doe
  select: Add to guest list | Add one person to the guest list | Add {count} people to the guest list
</i18n>
