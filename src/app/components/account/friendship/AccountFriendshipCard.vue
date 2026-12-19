<template>
  <AppCard
    class="relative flex flex-col items-center gap-1 p-5 has-focus-visible:focus-ring"
    data-testid="friends-card"
  >
    <div
      v-if="friendAccountIds.length"
      aria-hidden="true"
      class="relative mb-3 h-16 w-20"
    >
      <AccountProfilePicture
        v-for="(friendAccountId, index) in friendAccountIds.slice(0, 3)"
        :key="friendAccountId"
        :account-id="friendAccountId"
        class="absolute size-10 rounded-medium border-2 border-surface-raised"
        height="40"
        :style="previewStyles[index]"
        width="40"
      />
    </div>
    <div v-else class="mb-3 flex h-16 items-center justify-center">
      <AppIconUsers class="size-10 text-fg-2" />
    </div>
    <span v-if="friendCount" class="text-heading-large">
      {{ friendCount }}
    </span>
    <AppButton
      :aria-label="t('friends')"
      class="focus-visible:ring-0"
      size="none"
      :to="
        localePath({
          name: 'account-view-username-friend',
          params: { username },
        })
      "
      variant="ghost"
    >
      <!-- the overlay stretches the link over the whole card -->
      <span class="absolute inset-0 z-10" />
      <span class="text-body-small text-link">
        {{ t('friends') }}
      </span>
    </AppButton>
  </AppCard>
</template>

<script setup lang="ts">
import { graphql } from '~~/gql/generated'
import { FriendshipStatus } from '~~/gql/generated/graphcache'

// compiler
const { signedInAccountId, username } = defineProps<{
  signedInAccountId: string
  username: string
}>()

// api data
// Row level security only shows the friendships of the signed in account. The
// count is the accepted ones of the first page, as friendships cannot be
// filtered by status and a separately conditioned query for requested ones
// would merge into this one in the cache, as both are `allFriendships`.
const friendshipCountQuery = useApiQuery({
  query: graphql(`
    query FriendshipCount($first: Int!) {
      allFriendships(first: $first) {
        nodes {
          aAccountId
          bAccountId
          id
          status
        }
      }
    }
  `),
  variables: { first: ITEMS_PER_PAGE_LARGE },
})
await useApiData([friendshipCountQuery])
const friendAccountIds = computed(() =>
  (friendshipCountQuery.data.value?.allFriendships?.nodes ?? [])
    .filter((friendship) => friendship.status === FriendshipStatus.Accepted)
    .map((friendship) =>
      friendship.aAccountId === signedInAccountId
        ? friendship.bAccountId
        : friendship.aAccountId,
    ),
)
const friendCount = computed(() => friendAccountIds.value.length)

// template
const localePath = useLocalePath()
const { t } = useI18n()
const previewStyles = [
  { left: '10px', top: '0px', transform: 'rotate(-8deg)' },
  { left: '28px', top: '5px', transform: 'rotate(5deg)' },
  { left: '0px', top: '24px', transform: 'rotate(12deg)' },
]
</script>

<i18n lang="yaml">
de:
  friends: Freunde
en:
  friends: Friends
</i18n>
