<template>
  <Loader :api is-page>
    <AppError
      v-if="!contact"
      :error="{ data: { vibetype: t('errorContactMissing') }, status: 404 }"
    />
    <div v-else class="flex flex-1 flex-col">
      <LayoutTopBar>
        <template #back>
          <ButtonIconBackRoute :to="redirectPath" />
        </template>
        {{ title }}
      </LayoutTopBar>
      <LayoutPage>
        <div class="flex flex-col gap-4">
          <AppTabs
            v-model="tab"
            :aria-label="t('tabsLabel')"
            is-filled
            :items="tabItems"
          />
          <!-- `v-show` keeps unsaved form input while the other tab is open -->
          <FormContact
            v-show="tab === 'contact'"
            :contact
            :contact-group-ids
            @submit-success="store.navigateBack(redirectPath)"
          />
          <ContactGuestEventList
            v-show="tab === 'invitations'"
            :events="guestEvents"
            :total-count="
              api.data.contactByRowId?.guestsByContactId.totalCount ?? 0
            "
          />
        </div>
      </LayoutPage>
    </div>
  </Loader>
</template>

<script setup lang="ts">
import { graphql } from '~~/gql/generated'
import { getContactItem } from '~~/shared/utils/contact'

const localePath = useLocalePath()
const route = useRoute()
const store = useStore()
const { t } = useI18n()

// validation
await useSignInRequired()

// data
const redirectPath = getRedirectPath(
  route.query.redirect,
  localePath('contact'),
)
const title = t('title')
const tab = ref<'contact' | 'invitations'>('contact')
const tabItems = computed(() => [
  { label: t('tabContact'), value: 'contact' as const },
  { label: t('tabInvitations'), value: 'invitations' as const },
])

// api data
const contactQuery = useApiQuery({
  query: graphql(`
    query ContactByRowId($first: Int!, $id: UUID!) {
      contactByRowId(rowId: $id) {
        ...ContactItem
        contactGroupMembersByContactId {
          nodes {
            contactGroupId
          }
        }
        guestsByContactId(first: $first) {
          nodes {
            eventByEventId {
              accountByCreatedBy {
                id
                username
              }
              id
              name
              slug
              start
              timeZone
            }
            id
          }
          totalCount
        }
      }
    }
  `),
  variables: {
    // Lists the first page only, the heading still counts all of them.
    first: ITEMS_PER_PAGE_LARGE,
    id: route.params.id,
  },
})
const api = await useApiData([contactQuery])

// computations
const contact = computed(() => getContactItem(api.value.data.contactByRowId))
const contactGroupIds = computed(
  () =>
    api.value.data.contactByRowId?.contactGroupMembersByContactId.nodes.map(
      ({ contactGroupId }) => contactGroupId,
    ) ?? [],
)
const guestEvents = computed(() =>
  (api.value.data.contactByRowId?.guestsByContactId.nodes || [])
    .map((guest) => guest.eventByEventId)
    .filter(isNeitherNullNorUndefined)
    .sort((a, b) => b.start.localeCompare(a.start)),
)

// initialization
useHeadDefault({ title })
</script>

<i18n lang="yaml">
de:
  errorContactMissing: Dieser Kontakt existiert nicht mehr. Er wurde möglicherweise gelöscht. Alle Deine Kontakte findest Du in Deinem Kontaktbuch.
  tabContact: Kontakt
  tabInvitations: Einladungen
  tabsLabel: Bereiche der Seite
  title: Kontakt bearbeiten
en:
  errorContactMissing: This contact doesn't exist anymore. It may have been deleted. You can find all your contacts in your contact book.
  tabContact: Contact
  tabInvitations: Invitations
  tabsLabel: Page sections
  title: Edit contact
</i18n>
