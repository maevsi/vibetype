import { useMutation } from '@urql/vue'

import { graphql } from '~~/gql/generated'
import { FriendshipStatus } from '~~/gql/generated/graphcache'

// The friendship mutations of the signed in account with another account,
// shared by every place that offers them.
export const useFriendshipMutations = () => {
  const store = useStore()
  const requestFriendshipMutation = useMutation(
    graphql(`
      mutation FriendshipRequest($input: FriendshipRequestInput!) {
        friendshipRequest(input: $input) {
          result
        }
      }
    `),
  )
  const deleteFriendshipMutation = useMutation(
    graphql(`
      mutation DeleteFriendshipByAAccountIdAndBAccountId(
        $input: DeleteFriendshipByAAccountIdAndBAccountIdInput!
      ) {
        deleteFriendshipByAAccountIdAndBAccountId(input: $input) {
          clientMutationId
        }
      }
    `),
  )
  const updateFriendshipMutation = useMutation(
    graphql(`
      mutation UpdateFriendshipByAAccountIdAndBAccountId(
        $input: UpdateFriendshipByAAccountIdAndBAccountIdInput!
      ) {
        updateFriendshipByAAccountIdAndBAccountId(input: $input) {
          clientMutationId
        }
      }
    `),
  )

  const getSignedInAccountId = () => {
    if (!store.signedInAccountId)
      throw new Error('Friendships require a signed in account')

    return store.signedInAccountId
  }

  return {
    acceptFriendship: (accountId: string) =>
      updateFriendshipMutation.executeMutation({
        input: {
          ...getFriendshipAccountIds(getSignedInAccountId(), accountId),
          friendshipPatch: { status: FriendshipStatus.Accepted },
        },
      }),
    deleteFriendship: (accountId: string) =>
      deleteFriendshipMutation.executeMutation({
        input: getFriendshipAccountIds(getSignedInAccountId(), accountId),
      }),
    requestFriendship: (accountId: string) =>
      requestFriendshipMutation.executeMutation({ input: { accountId } }),
    isPending: computed(
      () =>
        requestFriendshipMutation.fetching.value ||
        deleteFriendshipMutation.fetching.value ||
        updateFriendshipMutation.fetching.value,
    ),
  }
}
