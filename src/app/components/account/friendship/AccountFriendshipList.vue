<template>
  <Loader :api>
    <div class="flex flex-col gap-6">
      <section
        v-if="friendshipRequests.length"
        :aria-label="t('requests')"
        class="flex flex-col gap-3"
      >
        <span class="text-heading-medium text-balance">
          {{ t('requests') }}
        </span>
        <ul class="flex flex-col gap-3">
          <li
            v-for="account in friendshipRequests"
            :key="account.rowId"
            class="flex flex-col gap-2"
          >
            <AccountCard :account />
            <div class="flex gap-2">
              <AppButton
                :aria-label="t('requestAccept', { username: account.username })"
                class="flex-1"
                :disabled="isPending"
                size="small"
                @click="accept(account)"
              >
                {{ t('accept') }}
              </AppButton>
              <AppButton
                :aria-label="
                  t('requestDecline', { username: account.username })
                "
                class="flex-1"
                :disabled="isPending"
                size="small"
                variant="secondary"
                @click="decline(account)"
              >
                {{ t('decline') }}
              </AppButton>
            </div>
          </li>
        </ul>
      </section>
      <section :aria-label="t('friends')" class="flex flex-col gap-3">
        <span
          v-if="friendshipRequests.length"
          class="text-heading-medium text-balance"
        >
          {{ t('friends') }}
        </span>
        <ul v-if="friends.length" class="flex flex-col gap-3">
          <li
            v-for="account in friends"
            :key="account.rowId"
            class="flex items-center gap-2"
          >
            <AccountCard :account class="min-w-0 flex-1" />
            <AppButton
              :aria-label="t('friendRemove', { username: account.username })"
              :disabled="isPending"
              size="small"
              variant="secondary-critical"
              @click="openRemoveDrawer(account)"
            >
              {{ t('remove') }}
            </AppButton>
          </li>
        </ul>
        <span v-else-if="!canLoadMore" class="text-body">
          {{ t('friendsNone') }}
        </span>
        <AppButton
          :aria-label="t('friendsFind')"
          :to="localePath({ name: 'account' })"
          variant="secondary"
        >
          <AppIconSearch />
          {{ t('friendsFind') }}
        </AppButton>
      </section>
    </div>
    <AccountFriendshipRemoveDrawer
      v-if="friendRemoveAccount"
      v-model:open="isRemoveDrawerOpen"
      :account-id="friendRemoveAccount.rowId"
      :username="friendRemoveAccount.username"
      @error="refetch"
    />
  </Loader>
</template>

<script setup lang="ts">
import { graphql } from '~~/gql/generated'
import { FriendshipStatus } from '~~/gql/generated/graphcache'

type FriendAccount = { rowId: string; username: string }

// compiler
const { signedInAccountId } = defineProps<{
  signedInAccountId: string
}>()

// api data
// Row level security only shows the friendships of the signed in account, so
// every friendship returned involves it.
const after = ref<string | null>()
const friendshipsQuery = useApiQuery({
  query: graphql(`
    query AccountFriendships($after: Cursor, $first: Int!) {
      allFriendships(after: $after, first: $first) {
        nodes {
          aAccountId
          accountByAAccountId {
            id
            rowId
            username
          }
          accountByBAccountId {
            id
            rowId
            username
          }
          createdBy
          id
          status
        }
        pageInfo {
          endCursor
          hasNextPage
        }
      }
    }
  `),
  variables: computed(() => ({
    after: after.value,
    first: ITEMS_PER_PAGE_LARGE,
  })),
})
const api = await useApiData([friendshipsQuery])
const friendships = computed(() =>
  (friendshipsQuery.data.value?.allFriendships?.nodes ?? []).flatMap(
    (friendship) => {
      const account =
        friendship.aAccountId === signedInAccountId
          ? friendship.accountByBAccountId
          : friendship.accountByAAccountId

      return account ? [{ account, friendship }] : []
    },
  ),
)
const friends = computed(() =>
  friendships.value
    .filter(({ friendship }) => friendship.status === FriendshipStatus.Accepted)
    .map(({ account }) => account),
)
const friendshipRequests = computed(() =>
  friendships.value
    .filter(
      ({ friendship }) =>
        friendship.status === FriendshipStatus.Requested &&
        friendship.createdBy !== signedInAccountId,
    )
    .map(({ account }) => account),
)
const pageInfo = computed(
  () => friendshipsQuery.data.value?.allFriendships?.pageInfo,
)
const canLoadMore = computed(() => !!pageInfo.value?.hasNextPage)
const loadMore = () => {
  after.value = pageInfo.value?.endCursor
}
useInfiniteScroll({ canLoadMore, loadMore })
// Sent requests are no list entries, so a page can show nothing and not
// scroll, which would never trigger loading more.
watchEffect(() => {
  if (
    !friends.value.length &&
    !friendshipRequests.value.length &&
    canLoadMore.value &&
    !friendshipsQuery.fetching.value
  )
    loadMore()
})

// mutations
const { acceptFriendship, deleteFriendship, isPending } =
  useFriendshipMutations()
const { t } = useI18n()
const executeUrqlRequest = useExecuteUrqlRequest()
const { polite } = useAnnouncer()
// The friendship may be gone already, e.g. withdrawn by the other account, so
// the shown state is fetched again after a failure.
const refetch = () =>
  friendshipsQuery.executeQuery({ requestPolicy: 'network-only' })
const accept = async (account: FriendAccount) => {
  const result = await executeUrqlRequest({
    errorMessageI18n: t('errorAccept'),
    request: acceptFriendship(account.rowId),
  })

  if (!result) {
    await refetch()
    return
  }

  polite(t('accepted', { username: account.username }))
}
const decline = async (account: FriendAccount) => {
  const result = await executeUrqlRequest({
    errorMessageI18n: t('errorDecline'),
    request: deleteFriendship(account.rowId),
  })

  if (!result) {
    await refetch()
    return
  }

  polite(t('declined', { username: account.username }))
}

// drawer
const isRemoveDrawerOpen = ref<boolean>()
const friendRemoveAccount = ref<FriendAccount>()
const openRemoveDrawer = (account: FriendAccount) => {
  friendRemoveAccount.value = account
  isRemoveDrawerOpen.value = true
}

// template
const localePath = useLocalePath()
</script>

<i18n lang="yaml">
de:
  accept: Annehmen
  accepted: Du bist jetzt mit {username} befreundet.
  decline: Ablehnen
  declined: Die Freundschaftsanfrage von {username} wurde abgelehnt.
  errorAccept: Die Freundschaftsanfrage konnte nicht angenommen werden!
  errorDecline: Die Freundschaftsanfrage konnte nicht abgelehnt werden!
  friendRemove: '{username} als Freund entfernen'
  friends: Freunde
  friendsFind: Freunde finden
  friendsNone: Du hast noch keine Freunde hinzugefügt.
  remove: Entfernen
  requestAccept: Anfrage von {username} annehmen
  requestDecline: Anfrage von {username} ablehnen
  requests: Freundschaftsanfragen
en:
  accept: Accept
  accepted: You are now friends with {username}.
  decline: Decline
  declined: The friend request from {username} was declined.
  errorAccept: The friend request could not be accepted!
  errorDecline: The friend request could not be declined!
  friendRemove: Remove {username} from your friends
  friends: Friends
  friendsFind: Find friends
  friendsNone: You have not added any friends yet.
  remove: Remove
  requestAccept: Accept {username}'s request
  requestDecline: Decline {username}'s request
  requests: Friend requests
</i18n>
