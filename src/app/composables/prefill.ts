import { graphql } from '~~/gql/generated'

export const useUserPrefill = async () => {
  const store = useStore()
  const prefillQuery = await useApiQuery({
    query: graphql(`
      query UserPrefill($accountId: UUID!) {
        accountByRowId(rowId: $accountId) {
          displayName
          id
        }
        contactByCreatedByAndAccountId(
          accountId: $accountId
          createdBy: $accountId
        ) {
          emailAddresses
          firstName
          id
          lastName
        }
      }
    `),
    variables: {
      accountId: store.signedInAccountId ?? '',
    },
    pause: !store.signedInAccountId,
  })

  // the account's own email address stays private, so only one the user added to their own contact can be offered
  const contactOwn = prefillQuery.data.value?.contactByCreatedByAndAccountId

  return {
    userEmailAddress: contactOwn?.emailAddresses?.[0] ?? '',
    userName:
      [contactOwn?.firstName, contactOwn?.lastName].filter(Boolean).join(' ') ||
      prefillQuery.data.value?.accountByRowId?.displayName ||
      '',
  }
}
