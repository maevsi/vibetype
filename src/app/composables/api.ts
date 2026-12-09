import type { OperationResult } from '@urql/core'
import type {
  AnyVariables,
  UseMutationResponse,
  UseQueryResponse,
} from '@urql/vue'

// TODO: account for errors in page setups
export const useApiData = async <
  T extends UseMutationResponse<S, V> | UseQueryResponse<S, V>,
  S,
  V extends AnyVariables = AnyVariables,
>(
  queriesInput: T[] = [],
) => {
  const queries = import.meta.server
    ? await Promise.all(queriesInput)
    : queriesInput

  const apiData = computed(() =>
    readonly({
      data: queries.reduce(
        (p, c) => (c.data.value ? { ...p, ...c.data.value } : p),
        {} as NonNullable<UnionToIntersection<NonNullable<T['data']['value']>>>,
      ),
      errors: queries.flatMap((query) =>
        query.error.value ? [query.error.value] : [],
      ),
      // a stale result may be a partial one from the cache, in which
      // graphcache nulls the parent of a field it no longer holds, so pages
      // would take it for missing data and show their error page until the
      // refetch, which then cannot replace it
      isFetching: queries.some(
        (query) =>
          query.fetching.value || ('stale' in query && query.stale.value),
      ),
      // mutations are left out, as repeating one could apply it twice
      retry: () =>
        queries.forEach((query) => {
          if ('executeQuery' in query && query.error.value)
            query.executeQuery({ requestPolicy: 'network-only' })
        }),
    }),
  )

  watch(
    () => apiData.value.errors,
    (current, previous) => {
      current
        .filter((error) => !previous.includes(error))
        .forEach((error) => console.error(error)) // TODO: only log errors for unhandled errors
    },
  )

  return apiData
}

export const useApiErrorModel = ({
  errorModel,
  errors,
  postgresErrorMap,
}: {
  errorModel: Ref<Error | undefined>
  errors: () => Parameters<typeof getCombinedErrorMessages>[0]
  postgresErrorMap?: Record<string, string>
}) =>
  watch(errors, (current) => {
    errorModel.value = current.length
      ? new Error(getCombinedErrorMessages(current, postgresErrorMap)[0])
      : undefined
  })

export const useExecuteUrqlRequest = () => {
  const { t } = useI18n({ useScope: 'global' })
  const alertError = useAlertError()

  return async <S, V extends AnyVariables = AnyVariables>({
    errorMessageI18n,
    progress,
    request,
  }: {
    errorMessageI18n: string
    progress?: {
      id: string
      idArray: string[]
    } // TODO: evaluate turning this non-optional
    request: Promise<OperationResult<S, V>>
  }) => {
    if (progress) progress.idArray.push(progress.id)

    const result = await request

    if (progress)
      progress.idArray.splice(progress.idArray.indexOf(progress.id), 1)

    if (result.error) {
      const isModerated = result.error.graphQLErrors.some(
        (graphqlError: AppGraphQLError) =>
          getGraphQLErrorCode(graphqlError) === MODERATION_ERROR_CODE,
      )

      alertError({
        error: result.error,
        messageI18n: isModerated ? t('globalErrorModerated') : errorMessageI18n,
      })
      return
    }

    if (!result.data) {
      alertError(t('globalErrorNoData'))
      return
    }

    return result
  }
}
