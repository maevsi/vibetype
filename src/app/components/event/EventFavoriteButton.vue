<template>
  <AppButton
    v-if="store.signedInAccountId || isSignInRequired"
    :aria-label="isFavorite ? t('favoriteDelete') : t('favoriteCreate')"
    :loading="isFavoritePending"
    size="none"
    variant="ghost"
    @click="toggleEventFavorite"
  >
    <AppIconBookmarkFilled
      v-if="isFavorite"
      :class="cn('text-accent-pink', iconClass)"
    />
    <AppIconBookmark
      v-else
      :class="cn('text-fg-1' /*'text-fg-2'*/, iconClass)"
    />
    <template #loading />
  </AppButton>
</template>

<script setup lang="ts">
import { useMutation } from '@urql/vue'
import type { DeepReadonly, HtmlHTMLAttributes } from 'vue'

import { cn } from '@/utils/shadcn'
import { graphql } from '~~/gql/generated'

const {
  event,
  iconClass = undefined,
  isSignInRequired = false,
} = defineProps<{
  event: DeepReadonly<{
    eventFavoritesByEventId?: {
      nodes: {
        createdBy: string
        rowId: string
      }[]
    } | null
    rowId: string
  }>
  iconClass?: HtmlHTMLAttributes['class']
  /** The viewer has no account, so has no saved events, and a click leads to the sign-in. */
  isSignInRequired?: boolean
}>()

const localePath = useLocalePath()
const route = useRoute()
const store = useStore()
const { t } = useI18n()
const executeUrqlRequest = useExecuteUrqlRequest()

const createEventFavoriteMutation = useMutation(
  graphql(`
    mutation CreateEventFavorite($input: CreateEventFavoriteInput!) {
      createEventFavorite(input: $input) {
        eventFavorite {
          createdBy
          eventByEventId {
            id
          }
          eventId
          id
          rowId
        }
      }
    }
  `),
)
const deleteEventFavoriteByRowIdMutation = useMutation(
  graphql(`
    mutation DeleteEventFavoriteByRowId(
      $input: DeleteEventFavoriteByRowIdInput!
    ) {
      deleteEventFavoriteByRowId(input: $input) {
        eventFavorite {
          eventByEventId {
            id
          }
          id
          rowId
        }
      }
    }
  `),
)
const isFavoritePending = computed(
  () =>
    createEventFavoriteMutation.fetching.value ||
    deleteEventFavoriteByRowIdMutation.fetching.value,
)
// `favoriteOverride` tracks the result of the latest toggle locally: some
// callers (e.g. the dashboard recommendations) pass in an `event` snapshot
// that never refreshes from the cache, so `isFavorite` can't rely on the
// prop alone to reflect a toggle performed in this component instance.
// `undefined` = defer to the prop, `null` = locally unfavorited.
const favoriteOverride = ref<{ createdBy: string; rowId: string } | null>()
const currentFavorite = computed(() =>
  favoriteOverride.value === undefined
    ? event.eventFavoritesByEventId?.nodes[0]
    : favoriteOverride.value,
)
const isFavorite = computed(
  () =>
    !!(
      !isSignInRequired &&
      store.signedInAccountId &&
      currentFavorite.value?.createdBy &&
      currentFavorite.value.createdBy === store.signedInAccountId
    ),
)
const toggleEventFavorite = async () => {
  if (isSignInRequired)
    return navigateTo({
      path: localePath('session-create'),
      query: { to: route.fullPath },
    })

  if (isFavorite.value) {
    const favorite = currentFavorite.value
    if (!favorite) return

    const result = await executeUrqlRequest({
      errorMessageI18n: t('favoriteDeleteError'),
      request: deleteEventFavoriteByRowIdMutation.executeMutation({
        input: {
          rowId: favorite.rowId,
        },
      }),
    })
    if (result) favoriteOverride.value = null
  } else {
    if (!store.signedInAccountId) return

    const result = await executeUrqlRequest({
      errorMessageI18n: t('favoriteCreateError'),
      request: createEventFavoriteMutation.executeMutation({
        input: {
          eventFavorite: {
            createdBy: store.signedInAccountId,
            eventId: event.rowId,
          },
        },
      }),
    })
    const created = result?.data?.createEventFavorite?.eventFavorite
    if (created)
      favoriteOverride.value = {
        createdBy: created.createdBy,
        rowId: created.rowId,
      }
  }
}
</script>

<i18n lang="yaml">
de:
  favoriteCreate: Veranstaltung merken
  favoriteCreateError: Veranstaltung konnte nicht gemerkt werden. Prüfe Deine Verbindung und versuche es erneut.
  favoriteDelete: Nicht mehr merken
  favoriteDeleteError: Veranstaltung konnte nicht entfernt werden. Prüfe Deine Verbindung und versuche es erneut.
en:
  favoriteCreate: Save event
  favoriteCreateError: Event could not be saved. Check your connection and try again.
  favoriteDelete: Unsave event
  favoriteDeleteError: Event could not be removed from your saved events. Check your connection and try again.
</i18n>
