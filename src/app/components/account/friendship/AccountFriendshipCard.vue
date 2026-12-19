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
        v-for="(friendAccountId, index) in friendAccountIds"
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
// Row level security only shows the friendships of the signed in account, and
// a requested friendship is the only one that was never updated.
const friendshipCountQuery = useApiQuery({
  query: graphql(`
    query FriendshipCount {
      allFriendships(first: 6) {
        nodes {
          aAccountId
          bAccountId
          id
          status
        }
        totalCount
      }
      friendshipsRequested: allFriendships(condition: { updatedBy: null }) {
        nodes {
          id
        }
        totalCount
      }
    }
  `),
})
await useApiData([friendshipCountQuery])
const friendCount = computed(() => {
  const data = friendshipCountQuery.data.value

  return data?.allFriendships
    ? data.allFriendships.totalCount -
        (data.friendshipsRequested?.totalCount ?? 0)
    : undefined
})
const friendAccountIds = computed(() =>
  (friendshipCountQuery.data.value?.allFriendships?.nodes ?? [])
    .filter((friendship) => friendship.status === FriendshipStatus.Accepted)
    .map((friendship) =>
      friendship.aAccountId === signedInAccountId
        ? friendship.bAccountId
        : friendship.aAccountId,
    )
    .slice(0, 3),
)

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
