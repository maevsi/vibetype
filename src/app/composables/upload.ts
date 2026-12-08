import { useMutation } from '@urql/vue'
import prettyBytes from 'pretty-bytes'
import { DetailedError, Upload } from 'tus-js-client'

import { graphql } from '~~/gql/generated'
import type { AllUploadsQueryVariables } from '~~/gql/generated/graphql'

export type UploadListItem = {
  readonly createdAt: string
  readonly eventUploadsByUploadId: {
    readonly nodes: readonly {
      readonly eventByEventId?: {
        readonly accountByCreatedBy?: {
          readonly username: string
        } | null
        readonly name: string
        readonly slug: string
      } | null
      readonly isHeaderImage?: boolean | null
      readonly rowId: string
    }[]
  }
  readonly name?: string | null
  readonly profilePicturesByUploadId: {
    readonly nodes: readonly { readonly rowId: string }[]
  }
  readonly rowId: string
  readonly sizeByte: number | string
  readonly storageKey?: string | null
}

export type UploadUsage =
  | {
      readonly eventName: string
      readonly eventSlug: string
      readonly kind: 'cover'
      readonly username?: string
    }
  | { readonly kind: 'profilePicture' }

export const getUploadUsages = (upload: UploadListItem): UploadUsage[] => [
  ...(upload.profilePicturesByUploadId.nodes.length
    ? [{ kind: 'profilePicture' } satisfies UploadUsage]
    : []),
  ...upload.eventUploadsByUploadId.nodes.flatMap((eventUpload) =>
    eventUpload.isHeaderImage && eventUpload.eventByEventId
      ? [
          {
            eventName: eventUpload.eventByEventId.name,
            eventSlug: eventUpload.eventByEventId.slug,
            kind: 'cover',
            username: eventUpload.eventByEventId.accountByCreatedBy?.username,
          } satisfies UploadUsage,
        ]
      : [],
  ),
]

export const useUploadBytesLabel = () => {
  const { locale } = useI18n()

  return (bytes: number | string) =>
    prettyBytes(Number(bytes), { locale: locale.value })
}

export type UploadQueueErrorCode =
  'decode' | 'moderated' | 'quota' | 'size' | 'type' | 'upload'

export type UploadQueueItem = {
  error?: UploadQueueErrorCode
  id: string
  name: string
  previewUrl: string
  progress: number
  status: 'failed' | 'preparing' | 'queued' | 'uploading'
}

class UploadQueueError extends Error {
  code: UploadQueueErrorCode

  constructor(code: UploadQueueErrorCode) {
    super(code)
    this.code = code
  }
}

const UPLOAD_CONCURRENCY = 2
const UPLOAD_QUALITY = 0.85

export const useUploadData = ({
  isPaused = false,
}: {
  isPaused?: MaybeRefOrGetter<boolean>
} = {}) => {
  const store = useStore()

  // data
  const after = ref<string | null>()

  // api data
  const accountUploadQuotaBytesQuery = useApiQuery({
    pause: isPaused,
    query: graphql(`
      query AccountUploadQuotaBytes {
        accountUploadQuotaBytes
      }
    `),
  })
  const accountUploadUsageBytesQuery = useApiQuery({
    pause: isPaused,
    query: graphql(`
      query AccountUploadUsageBytes {
        accountUploadUsageBytes
      }
    `),
  })
  const allUploadsQuery = useApiQuery({
    pause: isPaused,
    query: graphql(`
      query AllUploads($after: Cursor, $createdBy: UUID, $first: Int!) {
        allUploads(
          after: $after
          condition: { createdBy: $createdBy }
          first: $first
        ) {
          nodes {
            createdAt
            eventUploadsByUploadId {
              nodes {
                eventByEventId {
                  accountByCreatedBy {
                    id
                    username
                  }
                  id
                  name
                  rowId
                  slug
                }
                id
                isHeaderImage
                rowId
              }
            }
            id
            name
            profilePicturesByUploadId {
              nodes {
                id
                rowId
              }
            }
            rowId
            sizeByte
            storageKey
          }
          pageInfo {
            endCursor
            hasNextPage
          }
          totalCount
        }
      }
    `),
    variables: computed<AllUploadsQueryVariables>(() => ({
      after: after.value,
      createdBy: store.signedInAccountId,
      first: ITEMS_PER_PAGE_LARGE,
    })),
  })
  const queries = [
    accountUploadQuotaBytesQuery,
    accountUploadUsageBytesQuery,
    allUploadsQuery,
  ]

  // computations
  const accountUploadQuotaBytes = computed(() =>
    accountUploadQuotaBytesQuery.data.value?.accountUploadQuotaBytes == null
      ? undefined
      : Number(accountUploadQuotaBytesQuery.data.value.accountUploadQuotaBytes),
  )
  const accountUploadUsageBytes = computed(() =>
    accountUploadUsageBytesQuery.data.value?.accountUploadUsageBytes == null
      ? undefined
      : Number(accountUploadUsageBytesQuery.data.value.accountUploadUsageBytes),
  )
  const errors = computed(() =>
    queries.flatMap((query) => (query.error.value ? [query.error.value] : [])),
  )
  const hasNextPage = computed(
    () => !!allUploadsQuery.data.value?.allUploads?.pageInfo.hasNextPage,
  )
  const isFetching = computed(() =>
    queries.some((query) => query.fetching.value),
  )
  // the API offers no order by creation time, so the loaded page is sorted here
  const uploads = computed<UploadListItem[]>(() =>
    (allUploadsQuery.data.value?.allUploads?.nodes ?? [])
      .filter(isNeitherNullNorUndefined)
      .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt)),
  )

  // methods
  const loadMore = () => {
    after.value = allUploadsQuery.data.value?.allUploads?.pageInfo.endCursor
  }
  // tusd sets `storageKey` and the quota trigger counts behind GraphQL's back, so the cache can't know
  const refetch = () =>
    Promise.all([
      accountUploadUsageBytesQuery.executeQuery({
        requestPolicy: 'network-only',
      }),
      allUploadsQuery.executeQuery({ requestPolicy: 'network-only' }),
    ])

  return {
    accountUploadQuotaBytes,
    accountUploadUsageBytes,
    errors,
    hasNextPage,
    isFetching,
    loadMore,
    queries,
    refetch,
    uploads,
  }
}

export const useUploadQueue = ({
  getBytesRemaining,
  onUploaded,
  refetch,
}: {
  getBytesRemaining: () => number | undefined
  onUploaded?: (uploadRowId: string) => unknown
  refetch: () => Promise<unknown>
}) => {
  const runtimeConfig = useRuntimeConfig()
  const store = useStore()
  const tusdFilesUrl = useTusdFilesUrl()

  // data
  const items = ref<UploadQueueItem[]>([])
  const bytesInFlight = new Map<string, number>()
  const cancellations = new Map<string, () => Promise<void>>()
  const cancelledIds = new Set<string>()
  const files = new Map<string, File>()
  const partialUrls = new Map<string, () => string | null>()
  const activeCount = ref(0)
  const doneCount = ref(0)
  const rowIds = reactive(new Map<string, string>())

  // api data
  const createUploadMutation = useMutation(
    graphql(`
      mutation CreateUpload($input: CreateUploadInput!) {
        createUpload(input: $input) {
          clientMutationId
          upload {
            id
            rowId
          }
        }
      }
    `),
  )
  const deleteFailedUploadMutation = useMutation(
    graphql(`
      mutation DeleteFailedUpload($input: DeleteUploadByRowIdInput!) {
        deleteUploadByRowId(input: $input) {
          clientMutationId
        }
      }
    `),
  )

  // computations
  const pendingRowIds = computed(() => [...rowIds.values()])

  // methods
  const getItem = (id: string) => items.value.find((item) => item.id === id)
  const prepare = async (file: File) => {
    const mimeType = getImageMimeType(
      new Uint8Array(await file.slice(0, 16).arrayBuffer()),
    )

    if (!mimeType) throw new UploadQueueError('type')

    const bitmap = await createImageBitmap(file, {
      imageOrientation: 'from-image',
    }).catch(() => {
      throw new UploadQueueError('decode')
    })
    const size = getScaledSize(bitmap, UPLOAD_EDGE_MAXIMUM)
    const canvas = document.createElement('canvas')
    canvas.height = size.height
    canvas.width = size.width

    const context = canvas.getContext('2d')

    if (!context) {
      bitmap.close()
      throw new UploadQueueError('decode')
    }

    // JPEG has no transparency, which would turn black otherwise
    context.fillStyle = '#fff'
    context.fillRect(0, 0, size.width, size.height)
    context.drawImage(bitmap, 0, 0, size.width, size.height)
    bitmap.close()

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', UPLOAD_QUALITY),
    )

    if (!blob) throw new UploadQueueError('decode')

    return blob
  }
  const send = (item: UploadQueueItem, blob: Blob, uploadRowId: string) =>
    new Promise<void>((resolve, reject) => {
      const upload = new Upload(blob, {
        endpoint: tusdFilesUrl,
        // tusd serves the file with this type, falling back to `application/octet-stream` without it
        metadata: { filename: item.name, filetype: blob.type, id: uploadRowId },
        onError: (error) =>
          reject(
            error instanceof DetailedError &&
              error.originalResponse?.getBody() === MODERATION_ERROR_CODE
              ? new UploadQueueError('moderated')
              : error,
          ),
        onProgress: (bytesSent, bytesTotal) => {
          item.progress = Math.round((bytesSent / bytesTotal) * 100)
        },
        onSuccess: () => resolve(),
        removeFingerprintOnSuccess: true,
      })

      // tusd refuses to terminate an upload whose row still exists, so the partial file is terminated once the row is deleted
      cancellations.set(item.id, async () => {
        await upload.abort(false)
        reject(new UploadQueueError('upload'))
      })
      partialUrls.set(item.id, () => upload.url)
      upload.start()
    })
  const terminatePartial = async (id: string) => {
    const url = partialUrls.get(id)?.()

    partialUrls.delete(id)

    if (url) await Upload.terminate(url).catch(console.error)
  }
  const remove = (id: string) => {
    const item = getItem(id)

    if (item) URL.revokeObjectURL(item.previewUrl)

    items.value = items.value.filter((itemLocal) => itemLocal.id !== id)
    bytesInFlight.delete(id)
    cancellations.delete(id)
    cancelledIds.delete(id)
    files.delete(id)
    partialUrls.delete(id)
    rowIds.delete(id)

    if (!items.value.length) doneCount.value = 0
  }
  const run = async (item: UploadQueueItem) => {
    const file = files.get(item.id)

    if (!file || !store.signedInAccountId) return

    item.error = undefined
    item.progress = 0
    item.status = 'preparing'

    try {
      const blob = await prepare(file)

      if (blob.size > runtimeConfig.public[SITE_NAME].upload.sizeMax)
        throw new UploadQueueError('size')

      const bytesRemaining = getBytesRemaining()

      if (
        bytesRemaining !== undefined &&
        blob.size >
          bytesRemaining -
            [...bytesInFlight.values()].reduce((p, c) => p + c, 0)
      )
        throw new UploadQueueError('quota')

      if (cancelledIds.has(item.id)) return remove(item.id)

      const result = await createUploadMutation.executeMutation({
        input: {
          upload: {
            createdBy: store.signedInAccountId,
            name: item.name,
            sizeByte: blob.size,
          },
        },
      })
      const uploadRowId = getResultData(result)?.createUpload?.upload?.rowId

      if (!uploadRowId)
        throw new UploadQueueError(
          result.error?.graphQLErrors.some(
            (graphqlError) => getGraphQLErrorCode(graphqlError) === '53100',
          )
            ? 'quota'
            : 'upload',
        )

      rowIds.set(item.id, uploadRowId)

      if (cancelledIds.has(item.id)) throw new UploadQueueError('upload')

      bytesInFlight.set(item.id, blob.size)
      item.status = 'uploading'

      await send(item, blob, uploadRowId)

      return uploadRowId
    } catch (error) {
      const uploadRowId = rowIds.get(item.id)

      if (uploadRowId) {
        await deleteFailedUploadMutation.executeMutation({
          input: { rowId: uploadRowId },
        })
        await terminatePartial(item.id)
      }

      if (cancelledIds.has(item.id)) {
        remove(item.id)
      } else {
        console.error(error)
        item.error = error instanceof UploadQueueError ? error.code : 'upload'
        item.status = 'failed'
      }

      rowIds.delete(item.id)
      bytesInFlight.delete(item.id)
      await refetch()
    }
  }
  const handle = async (item: UploadQueueItem) => {
    const uploadRowId = await run(item)

    if (!uploadRowId) return

    await refetch()
    doneCount.value++
    remove(item.id)
    await onUploaded?.(uploadRowId)
  }
  const pump = () => {
    while (activeCount.value < UPLOAD_CONCURRENCY) {
      const item = items.value.find(
        (itemLocal) => itemLocal.status === 'queued',
      )

      if (!item) return

      item.status = 'preparing'
      activeCount.value++
      handle(item).finally(() => {
        activeCount.value--
        pump()
      })
    }
  }
  const add = (filesNew: File[]) => {
    for (const file of filesNew) {
      const id = crypto.randomUUID()

      files.set(id, file)
      items.value.push({
        id,
        name: file.name.trim().slice(0, UPLOAD_NAME_LENGTH_MAXIMUM) || id,
        previewUrl: URL.createObjectURL(file),
        progress: 0,
        status: 'queued',
      })
    }

    pump()
  }
  const cancel = async (id: string) => {
    const item = getItem(id)

    if (!item) return

    cancelledIds.add(id)

    if (item.status === 'queued' || item.status === 'failed') {
      remove(id)
    } else {
      await cancellations.get(id)?.()
    }
  }
  const cancelAll = () =>
    Promise.all(items.value.map((item) => cancel(item.id)))
  const retry = (id: string) => {
    const item = getItem(id)

    if (!item || item.status !== 'failed') return

    item.status = 'queued'
    pump()
  }

  return {
    add,
    cancel,
    cancelAll,
    doneCount,
    items,
    pendingRowIds,
    remove,
    retry,
  }
}
