<template>
  <AppAvatar
    :alt
    :class="classProps"
    :name="name || account?.displayName || `@${account?.username ?? ''}`"
    :seed="accountId"
    :size
    :src="profilePictureUrl"
  />
</template>

<script setup lang="ts">
import type { HtmlHTMLAttributes } from 'vue'

import { graphql } from '~~/gql/generated'

const {
  accountId,
  alt = undefined,
  class: classProps = undefined,
  name = undefined,
  size = undefined,
} = defineProps<
  {
    accountId: string
    alt?: string
    // the name shown beside the picture, whose initials stand in for a missing photo, else the account's own
    name?: string
    size?: 'default' | 'large' | 'small'
  } & { class?: HtmlHTMLAttributes['class'] }
>()

const TUSD_FILES_URL = useTusdFilesUrl()

// api data
const query = useApiQuery({
  query: graphql(`
    query AccountByRowId($id: UUID!) {
      accountByRowId(rowId: $id) {
        displayName
        id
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
    }
  `),
  variables: {
    id: accountId,
  },
})
const api = await useApiData([query])
const account = computed(() => api.value.data.accountByRowId)
const upload = computed(
  () => account.value?.profilePictureByAccountId?.uploadByUploadId,
)

// computations
const profilePictureUrl = computed(() =>
  upload.value?.storageKey
    ? TUSD_FILES_URL + upload.value.storageKey
    : undefined,
)
</script>
