import { graphql } from '~~/gql/generated'

export const useUserPrefill = async () => {
  const store = useStore()
  const prefillQuery = await useApiQuery({
    query: graphql(`
      query UserPrefill($accountId: UUID!) {
        accountEmailAddress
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

  const contactOwn = prefillQuery.data.value?.contactByCreatedByAndAccountId

  return {
    userEmailAddress:
      prefillQuery.data.value?.accountEmailAddress ||
      contactOwn?.emailAddresses?.[0] ||
      '',
    userName:
      [contactOwn?.firstName, contactOwn?.lastName].filter(Boolean).join(' ') ||
      prefillQuery.data.value?.accountByRowId?.displayName ||
      '',
  }
}
