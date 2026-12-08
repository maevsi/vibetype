import { useMutation } from '@urql/vue'
import type { OperationResult } from '@urql/vue'

import { graphql } from '~~/gql/generated'

export const useProfilePictureSet = () => {
  const store = useStore()

  // api data
  const profilePictureQuery = useApiQuery({
    pause: computed(() => !store.signedInAccountId),
    query: graphql(`
      query ProfilePictureOfAccount($id: UUID!) {
        accountByRowId(rowId: $id) {
          id
          profilePictureByAccountId {
            id
            rowId
          }
          rowId
        }
      }
    `),
    variables: computed(() => ({ id: store.signedInAccountId ?? '' })),
  })
  const createProfilePictureMutation = useMutation(
    graphql(`
      mutation CreateProfilePicture($input: CreateProfilePictureInput!) {
        createProfilePicture(input: $input) {
          profilePicture {
            id
            rowId
            uploadId
          }
        }
      }
    `),
  )
  const updateProfilePictureMutation = useMutation(
    graphql(`
      mutation UpdateProfilePictureByAccountId(
        $input: UpdateProfilePictureByAccountIdInput!
      ) {
        updateProfilePictureByAccountId(input: $input) {
          profilePicture {
            id
            rowId
            uploadId
          }
        }
      }
    `),
  )

  // computations
  const isPending = computed(
    () =>
      createProfilePictureMutation.fetching.value ||
      updateProfilePictureMutation.fetching.value,
  )

  // methods
  // an account has at most one profile picture, so an existing one is updated in place, which never leaves the account without one
  const setProfilePicture = (
    uploadId: string,
  ): Promise<OperationResult<unknown>> => {
    const accountId = store.signedInAccountId

    if (!accountId) throw new Error('A profile picture needs an account.')

    return profilePictureQuery.data.value?.accountByRowId
      ?.profilePictureByAccountId
      ? updateProfilePictureMutation.executeMutation({
          input: { accountId, profilePicturePatch: { uploadId } },
        })
      : createProfilePictureMutation.executeMutation({
          input: { profilePicture: { accountId, uploadId } },
        })
  }

  return { isPending, setProfilePicture }
}
