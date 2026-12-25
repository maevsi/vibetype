<template>
  <AppConfirmDeleteDrawer
    v-model:open="isOpen"
    :cancel-label="t('keepPreferences')"
    :confirm-label="t('reset')"
    :error
    :is-pending="isPending"
    :title="t('title')"
    @confirm="onConfirm"
    @restart="restart"
  >
    {{ t('question') }}
  </AppConfirmDeleteDrawer>
</template>

<script setup lang="ts">
import { useClientHandle } from '@urql/vue'

import { graphql } from '~~/gql/generated'
import {
  allPreferenceEventCategoriesQuery,
  getPreferenceEventCategoryItem,
} from '~~/shared/utils/preference/eventCategory'
import {
  allPreferenceEventFormatsQuery,
  getPreferenceEventFormatItem,
} from '~~/shared/utils/preference/eventFormat'
import {
  allPreferenceEventLocationsQuery,
  getPreferenceEventLocationItem,
} from '~~/shared/utils/preference/eventLocation'

const emit = defineEmits<{
  success: []
}>()

const isOpen = defineModel<boolean>('open', { default: false })

const { client } = useClientHandle()
const store = useStore()

const allPreferenceEventSizesForResetQuery = graphql(`
  query AllPreferenceEventSizesForReset {
    allPreferenceEventSizes {
      nodes {
        eventSize
        id
        rowId
      }
    }
  }
`)
const deletePreferenceEventCategoryForResetMutation = graphql(`
  mutation DeletePreferenceEventCategoryForReset(
    $input: DeletePreferenceEventCategoryByAccountIdAndCategoryIdInput!
  ) {
    deletePreferenceEventCategoryByAccountIdAndCategoryId(input: $input) {
      deletedPreferenceEventCategoryId
    }
  }
`)
const deletePreferenceEventFormatForResetMutation = graphql(`
  mutation DeletePreferenceEventFormatForReset(
    $input: DeletePreferenceEventFormatByAccountIdAndFormatIdInput!
  ) {
    deletePreferenceEventFormatByAccountIdAndFormatId(input: $input) {
      deletedPreferenceEventFormatId
    }
  }
`)
const deletePreferenceEventLocationForResetMutation = graphql(`
  mutation DeletePreferenceEventLocationForReset(
    $input: DeletePreferenceEventLocationByRowIdInput!
  ) {
    deletePreferenceEventLocationByRowId(input: $input) {
      deletedPreferenceEventLocationId
    }
  }
`)
const deletePreferenceEventSizeForResetMutation = graphql(`
  mutation DeletePreferenceEventSizeForReset(
    $input: DeletePreferenceEventSizeByAccountIdAndEventSizeInput!
  ) {
    deletePreferenceEventSizeByAccountIdAndEventSize(input: $input) {
      clientMutationId
    }
  }
`)

const { confirm, error, restart } = useMutationConfirmation()
const isPending = ref(false)

// the lists are fetched fresh, so rows added elsewhere are not missed;
// the graphcache updaters of the delete mutations then keep the cached lists and counts in sync
const reset = async () => {
  const accountId = store.signedInAccountId
  if (!accountId) return false

  const sizes = await confirm(
    client
      .query(
        allPreferenceEventSizesForResetQuery,
        {},
        { requestPolicy: 'network-only' },
      )
      .toPromise(),
  )
  if (!sizes) return false
  for (const node of sizes.data?.allPreferenceEventSizes?.nodes ?? []) {
    if (!node) continue
    const result = await confirm(
      client
        .mutation(deletePreferenceEventSizeForResetMutation, {
          input: { accountId, eventSize: node.eventSize },
        })
        .toPromise(),
    )
    if (!result) return false
  }

  const categories = await confirm(
    client
      .query(
        allPreferenceEventCategoriesQuery,
        {},
        { requestPolicy: 'network-only' },
      )
      .toPromise(),
  )
  if (!categories) return false
  for (const node of categories.data?.allPreferenceEventCategories?.nodes ??
    []) {
    const item = getPreferenceEventCategoryItem(node)
    if (!item) continue
    const result = await confirm(
      client
        .mutation(deletePreferenceEventCategoryForResetMutation, {
          input: { accountId, categoryId: item.categoryId },
        })
        .toPromise(),
    )
    if (!result) return false
  }

  const formats = await confirm(
    client
      .query(
        allPreferenceEventFormatsQuery,
        {},
        { requestPolicy: 'network-only' },
      )
      .toPromise(),
  )
  if (!formats) return false
  for (const node of formats.data?.allPreferenceEventFormats?.nodes ?? []) {
    const item = getPreferenceEventFormatItem(node)
    if (!item) continue
    const result = await confirm(
      client
        .mutation(deletePreferenceEventFormatForResetMutation, {
          input: { accountId, formatId: item.formatId },
        })
        .toPromise(),
    )
    if (!result) return false
  }

  const locations = await confirm(
    client
      .query(
        allPreferenceEventLocationsQuery,
        {},
        { requestPolicy: 'network-only' },
      )
      .toPromise(),
  )
  if (!locations) return false
  for (const node of locations.data?.allPreferenceEventLocations?.nodes ?? []) {
    const item = getPreferenceEventLocationItem(node)
    if (!item) continue
    const result = await confirm(
      client
        .mutation(deletePreferenceEventLocationForResetMutation, {
          input: { rowId: item.rowId },
        })
        .toPromise(),
    )
    if (!result) return false
  }

  return true
}

const onConfirm = async () => {
  isPending.value = true

  try {
    if (!(await reset())) return
  } finally {
    isPending.value = false
  }

  isOpen.value = false
  emit('success')
}

// template
const { t } = useI18n()
</script>

<i18n lang="yaml">
de:
  keepPreferences: Nein, behalten
  question: Möchtest Du wirklich alles zurücksetzen? Die App vergisst die Veranstaltungsgrößen, Kategorien, Formate und Orte, die sie gelernt hat, und Empfehlungen beginnen wieder bei null.
  reset: Zurücksetzen
  title: Empfehlungseinstellungen zurücksetzen
en:
  keepPreferences: No, keep them
  question: Do you really want to reset everything? The app forgets the event sizes, categories, formats and locations it learned, and recommendations start from scratch.
  reset: Reset
  title: Reset recommendation preferences
</i18n>
