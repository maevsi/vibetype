import {
  CombinedError,
  createClient,
  createRequest,
  ssrExchange as getSsrExchange,
  fetchExchange,
} from '@urql/core'
import type { ClientOptions } from '@urql/core'
import { offlineExchange as getOfflineExchange } from '@urql/exchange-graphcache'
import type { Cache } from '@urql/exchange-graphcache'
import { makeDefaultStorage } from '@urql/exchange-graphcache/default-storage'
import { relayPagination } from '@urql/exchange-graphcache/extras'
import { requestPolicyExchange } from '@urql/exchange-request-policy'
import { devtoolsExchange } from '@urql/devtools'
import type { AnyVariables, UseQueryArgs, UseQueryState } from '@urql/vue'
import { useClientHandle, useQuery } from '@urql/vue'
import type { useRuntimeConfig } from 'nuxt/app'
import { ref, toValue } from 'vue'

import type { GraphCacheConfig } from '~~/gql/generated/graphcache'
import schema from '~~/gql/generated/introspection'
import {
  allPreferenceEventCategoriesQuery,
  getPreferenceEventCategoryItem,
} from '~~/shared/utils/preference/eventCategory'
import {
  allPreferenceEventFormatsQuery,
  getPreferenceEventFormatItem,
} from '~~/shared/utils/preference/eventFormat'
import {
  allPreferenceEventLocationsQuery,
  getPreferenceEventLocationItem,
} from '~~/shared/utils/preference/eventLocation'
import {
  getFetchRetryingRateLimit,
  getFetchWithStatusText,
} from '~~/shared/utils/networking'
import {
  cacheEventFavoriteSet,
  cacheListAppend,
  cacheListRemove,
} from '~~/shared/utils/urqlCacheList'
import { removeRelayPaginationPagesStale } from '~~/shared/utils/urqlPagination'
import { getSsrHydrationExchanges } from '~~/shared/utils/urqlSsrHydration'

// A `useQuery` that settles on the server: the query is paused at creation,
// and awaiting the response executes it exactly once and fills its state, so
// the page and its head can be rendered with the data. The client behaves
// like a plain `useQuery`
// a function declaration, as an exported generic arrow function lists its type parameters as auto-imports, which breaks the Nitro v3 build // TODO: return to an arrow function once mlly skips them (https://github.com/unjs/mlly/issues/388)
export function useApiQuery<S, V extends AnyVariables = AnyVariables>(
  args: UseQueryArgs<S, V>,
) {
  const response = useQuery({
    ...args,
    ...(import.meta.server ? { pause: true } : {}),
  })

  if (import.meta.server) {
    const { client } = useClientHandle()
    const request = createRequest(
      toValue(args.query),
      // `toValue` resolves the variables' ref, but the optional `variables`
      // prop of the query args types them as `V | undefined`
      toValue(args.variables) as V,
    )
    // Built like `useQuery` builds it, so per query options such as an
    // `Authorization` header in `fetchOptions` reach the server request too
    const context = {
      ...('requestPolicy' in args
        ? { requestPolicy: toValue(args.requestPolicy) }
        : {}),
      ...toValue(args.context),
    }
    // A promise must never resolve to a thenable: the response itself is
    // one, so the state is returned without its `then`, or the resolution
    // would re-trigger it in an endless adoption loop
    const settle = (): Promise<UseQueryState<S, V>> =>
      client
        .executeQuery(request, context)
        .toPromise()
        .then(
          (result) => {
            response.data.value = result.data ?? undefined
            response.error.value = result.error ?? undefined
            response.fetching.value = false
            response.stale.value = false
            const { then: _then, ...state } = response
            return state
          },
          (error) => {
            response.error.value = new CombinedError(error)
            response.fetching.value = false
            const { then: _then, ...state } = response
            return state
          },
        )

    let promise: Promise<UseQueryState<S, V>>
    response.then = (onFulfilled, onRejected) => {
      promise ??= settle()
      return promise.then(onFulfilled, onRejected)
    }
  }

  return response
}

const UPLOAD_USAGE_QUERY_FIELDS = [
  'accountByRowId',
  'accountByUsername',
  'accountUploadUsageBytes',
  'allEvents',
  'allUploads',
  'eventByCreatedByAndSlug',
] as const

const QUERY_FIELDS_PAGINATED = [
  'allContactGroups',
  'allContacts',
  'allEvents',
  'allFriendships',
  'allGuests',
  'allUploads',
] as const

// Postgraphile's `...ByRowId` delete mutations only ever supply `rowId`,
// never the Relay `id` graphcache keys by default, so any type reachable
// through one of those mutations has to be keyed by `rowId` too, or
// `invalidateCache` below can't resolve a key and `cache.invalidate` throws.
const keyByRowId = (data: { rowId?: string | null }) => data.rowId ?? null

const invalidateCache = (
  cache: Cache,
  name: string,
  args?: {
    input: { rowId: string | number | null } | { id: string | number | null }
  },
) =>
  args
    ? cache.invalidate({
        __typename: name,
        ...('rowId' in args.input
          ? { rowId: args.input.rowId }
          : { id: args.input.id }),
      })
    : cache
        .inspectFields('Query')
        .filter((field) => field.fieldName === name)
        .forEach((field) => {
          cache.invalidate('Query', field.fieldKey)
        })

const FRIENDSHIP_QUERY_NAMES = [
  'allFriendships',
  'friendshipByAAccountIdAndBAccountId',
  'friendshipStatusByAttendance',
]

// The database's row level security hides a blocked account's accounts,
// contacts, events, friendships and guests, so every list of them changes
// with a block
const invalidateAccountBlockDependents = (cache: Cache) =>
  [
    'accountBlockAccounts',
    'accountSearch',
    'allContacts',
    'allEvents',
    'allGuests',
    'eventSearch',
    ...FRIENDSHIP_QUERY_NAMES,
  ].forEach((name) => invalidateCache(cache, name))

// A membership is only reachable through its contact, so the lists and details of contacts are refetched when memberships change
const invalidateContactGroupMemberDependents = (cache: Cache) =>
  ['allContacts', 'contactByRowId'].forEach((name) =>
    invalidateCache(cache, name),
  )

// A friendship shows up in the lists and counts of both of its accounts, so
// every query for friendships changes with one of them
const invalidateFriendships = (cache: Cache) =>
  FRIENDSHIP_QUERY_NAMES.forEach((name) => invalidateCache(cache, name))

export const getUrqlClient = async ({
  clientOptions,
  runtimeConfig,
  baseUrl,
  isSsr = true,
}: {
  clientOptions?: Partial<ClientOptions>
  runtimeConfig: ReturnType<typeof useRuntimeConfig>
  baseUrl: string
  isSsr?: boolean
}) => {
  const ssrExchange = getSsrExchange({
    isClient: import.meta.client,
  })

  const graphCacheConfig: GraphCacheConfig = {
    keys: {
      Contact: (data) => keyByRowId(data),
      ContactGroup: (data) => keyByRowId(data),
      EventFavorite: (data) => keyByRowId(data),
      GeographyPoint: () => null,
      Guest: (data) => keyByRowId(data),
      ProfilePicture: (data) => keyByRowId(data),
    },
    schema,
    resolvers: {
      Query: Object.fromEntries(
        QUERY_FIELDS_PAGINATED.map((name) => [name, relayPagination()]),
      ),
    },
    updates: {
      Query: Object.fromEntries(
        QUERY_FIELDS_PAGINATED.map((name) => [
          name,
          removeRelayPaginationPagesStale,
        ]),
      ),
      Mutation: {
        // the payload carries no account, so the profiles listing achievements are refetched instead
        achievementUnlock: (_result, _args, cache, _info) =>
          invalidateCache(cache, 'accountByUsername'),

        // create
        // the early bird achievement doubles as the program membership
        createAchievement: (_result, _args, cache, _info) =>
          ['accountByUsername', 'achievementByAccountIdAndAchievement'].forEach(
            (name) => invalidateCache(cache, name),
          ),
        createAccountBlock: (_result, _args, cache, _info) =>
          invalidateAccountBlockDependents(cache),
        createContact: (_result, _args, cache, _info) =>
          invalidateCache(cache, 'allContacts'),
        createContactGroup: (_result, _args, cache, _info) =>
          invalidateCache(cache, 'allContactGroups'),
        createContactGroupMember: (_result, _args, cache, _info) =>
          invalidateContactGroupMemberDependents(cache),
        createContactGroupMembers: (_result, _args, cache, _info) =>
          invalidateContactGroupMemberDependents(cache),
        createContactGroups: (_result, _args, cache, _info) =>
          invalidateCache(cache, 'allContactGroups'),
        createContacts: (_result, _args, cache, _info) =>
          invalidateCache(cache, 'allContacts'),
        createEvent: (_result, _args, cache, _info) => {
          invalidateCache(cache, 'allEvents')
          invalidateCache(cache, 'eventSearch')
        },
        createGuests: (_result, _args, cache, _info) => {
          invalidateCache(cache, 'allGuests')
          // the seat count of the event is part of the organizer's guest page
          invalidateCache(cache, 'accountByUsername')
        },
        createEventFavorite: (result, _args, cache, _info) => {
          const newNode = result.createEventFavorite?.eventFavorite
          if (!newNode?.eventByEventId?.id) return

          cacheEventFavoriteSet({
            cache,
            eventFavoriteRowId: newNode.rowId,
            eventId: newNode.eventByEventId.id,
          })
        },
        createEventCategoryMapping: (result, _args, cache, _info) => {
          const eventId =
            result.createEventCategoryMapping?.eventCategoryMapping
              ?.eventByEventId?.id
          if (!eventId) return

          cache.invalidate(
            { __typename: 'Event', id: eventId },
            'eventCategoryMappingsByEventId',
          )
        },
        createEventFormatMapping: (result, _args, cache, _info) => {
          const eventId =
            result.createEventFormatMapping?.eventFormatMapping?.eventByEventId
              ?.id
          if (!eventId) return

          cache.invalidate(
            { __typename: 'Event', id: eventId },
            'eventFormatMappingsByEventId',
          )
        },
        createEventUpload: (result, _args, cache, _info) => {
          const eventId =
            result.createEventUpload?.eventUpload?.eventByEventId?.id
          if (!eventId) return

          cache.invalidate(
            { __typename: 'Event', id: eventId },
            'eventUploadsByEventId',
          )
        },
        createPreferenceEventCategory: (result, _args, cache, _info) =>
          cacheListAppend({
            cache,
            getItemCreated: (result) =>
              result.createPreferenceEventCategory?.preferenceEventCategory,
            listKey: 'allPreferenceEventCategories',
            query: allPreferenceEventCategoriesQuery,
            result,
          }),
        createPreferenceEventFormat: (result, _args, cache, _info) =>
          cacheListAppend({
            cache,
            getItemCreated: (result) =>
              result.createPreferenceEventFormat?.preferenceEventFormat,
            listKey: 'allPreferenceEventFormats',
            query: allPreferenceEventFormatsQuery,
            result,
          }),
        createPreferenceEventLocation: (result, _args, cache, _info) =>
          cacheListAppend({
            cache,
            getItemCreated: (result) =>
              result.createPreferenceEventLocation?.preferenceEventLocation,
            listKey: 'allPreferenceEventLocations',
            query: allPreferenceEventLocationsQuery,
            result,
          }),
        createPreferenceEventSize: (_result, _args, cache, _info) =>
          invalidateCache(cache, 'allPreferenceEventSizes'),
        createUpload: (_result, _args, cache, _info) =>
          invalidateCache(cache, 'allUploads'),

        // delete
        deleteAccountBlockByCreatedByAndBlockedAccountId: (
          _result,
          _args,
          cache,
          _info,
        ) => invalidateAccountBlockDependents(cache),
        contactMerge: (_result, args, cache, _info) => {
          invalidateCache(cache, 'Contact', {
            input: { rowId: args.input.contactIdMerged },
          })
          invalidateCache(cache, 'allContacts')
          invalidateCache(cache, 'allGuests')
          invalidateContactGroupMemberDependents(cache)
        },
        deleteContactByRowId: (_result, args, cache, _info) =>
          invalidateCache(cache, 'Contact', args),
        deleteContactGroupByRowId: (_result, args, cache, _info) => {
          invalidateCache(cache, 'ContactGroup', args)
          invalidateContactGroupMemberDependents(cache)
        },
        deleteContactGroupMemberByContactGroupIdAndContactId: (
          _result,
          _args,
          cache,
          _info,
        ) => invalidateContactGroupMemberDependents(cache),
        eventDelete: (_result, _args, cache, _info) => {
          invalidateCache(cache, 'allEvents')
          invalidateCache(cache, 'eventSearch')
        },
        deleteFriendshipByAAccountIdAndBAccountId: (
          _result,
          _args,
          cache,
          _info,
        ) => invalidateFriendships(cache),
        deleteGuestByRowId: (_result, args, cache, _info) =>
          invalidateCache(cache, 'Guest', args),
        deleteEventFavoriteByRowId: (result, args, cache, _info) => {
          const eventId =
            result.deleteEventFavoriteByRowId?.eventFavorite?.eventByEventId?.id
          if (eventId)
            cacheEventFavoriteSet({ cache, eventFavoriteRowId: null, eventId })

          invalidateCache(cache, 'EventFavorite', args)
        },
        deleteEventCategoryMappingByEventIdAndCategoryId: (
          result,
          _args,
          cache,
          _info,
        ) => {
          const payload =
            result.deleteEventCategoryMappingByEventIdAndCategoryId
          if (!payload) return

          if (payload.deletedEventCategoryMappingId)
            cache.invalidate({
              __typename: 'EventCategoryMapping',
              id: payload.deletedEventCategoryMappingId,
            })

          const eventId = payload.eventCategoryMapping?.eventByEventId?.id
          if (eventId)
            cache.invalidate(
              { __typename: 'Event', id: eventId },
              'eventCategoryMappingsByEventId',
            )
        },
        deleteEventFormatMappingByEventIdAndFormatId: (
          result,
          _args,
          cache,
          _info,
        ) => {
          const payload = result.deleteEventFormatMappingByEventIdAndFormatId
          if (!payload) return

          if (payload.deletedEventFormatMappingId)
            cache.invalidate({
              __typename: 'EventFormatMapping',
              id: payload.deletedEventFormatMappingId,
            })

          const eventId = payload.eventFormatMapping?.eventByEventId?.id
          if (eventId)
            cache.invalidate(
              { __typename: 'Event', id: eventId },
              'eventFormatMappingsByEventId',
            )
        },
        deleteEventUploadByRowId: (result, _args, cache, _info) => {
          const payload = result.deleteEventUploadByRowId
          if (!payload) return

          if (payload.deletedEventUploadId)
            cache.invalidate({
              __typename: 'EventUpload',
              id: payload.deletedEventUploadId,
            })

          const eventId = payload.eventUpload?.eventByEventId?.id
          if (eventId)
            cache.invalidate(
              { __typename: 'Event', id: eventId },
              'eventUploadsByEventId',
            )
        },
        deletePreferenceEventCategoryByAccountIdAndCategoryId: (
          result,
          _args,
          cache,
          _info,
        ) =>
          cacheListRemove({
            cache,
            getItemDeletedId: (result) =>
              result.deletePreferenceEventCategoryByAccountIdAndCategoryId
                ?.deletedPreferenceEventCategoryId,
            getItemOfList: getPreferenceEventCategoryItem,
            listKey: 'allPreferenceEventCategories',
            query: allPreferenceEventCategoriesQuery,
            result,
          }),
        deletePreferenceEventFormatByAccountIdAndFormatId: (
          result,
          _args,
          cache,
          _info,
        ) =>
          cacheListRemove({
            cache,
            getItemDeletedId: (result) =>
              result.deletePreferenceEventFormatByAccountIdAndFormatId
                ?.deletedPreferenceEventFormatId,
            getItemOfList: getPreferenceEventFormatItem,
            listKey: 'allPreferenceEventFormats',
            query: allPreferenceEventFormatsQuery,
            result,
          }),
        deletePreferenceEventLocationByRowId: (result, _args, cache, _info) =>
          cacheListRemove({
            cache,
            getItemDeletedId: (result) =>
              result.deletePreferenceEventLocationByRowId
                ?.deletedPreferenceEventLocationId,
            getItemOfList: getPreferenceEventLocationItem,
            listKey: 'allPreferenceEventLocations',
            query: allPreferenceEventLocationsQuery,
            result,
          }),
        deleteAchievementByAccountIdAndAchievement: (
          _result,
          _args,
          cache,
          _info,
        ) =>
          ['accountByUsername', 'achievementByAccountIdAndAchievement'].forEach(
            (name) => invalidateCache(cache, name),
          ),
        deletePreferenceEventSizeByAccountIdAndEventSize: (
          _result,
          _args,
          cache,
          _info,
        ) => invalidateCache(cache, 'allPreferenceEventSizes'),
        createProfilePicture: (_result, _args, cache, _info) =>
          UPLOAD_USAGE_QUERY_FIELDS.forEach((name) =>
            invalidateCache(cache, name),
          ),
        deleteProfilePictureByRowId: (_result, args, cache, _info) =>
          invalidateCache(cache, 'ProfilePicture', args),
        // the database deletes the upload's profile picture and event covers with it
        deleteUploadByRowId: (_result, _args, cache, _info) =>
          UPLOAD_USAGE_QUERY_FIELDS.forEach((name) =>
            invalidateCache(cache, name),
          ),
        // the badges of the previous and the new profile picture's uploads change too
        updateProfilePictureByAccountId: (_result, _args, cache, _info) =>
          UPLOAD_USAGE_QUERY_FIELDS.forEach((name) =>
            invalidateCache(cache, name),
          ),

        // update
        friendshipRequest: (_result, _args, cache, _info) =>
          invalidateFriendships(cache),
        friendshipRequestByAttendance: (_result, _args, cache, _info) =>
          invalidateFriendships(cache),
        updateFriendshipByAAccountIdAndBAccountId: (
          _result,
          _args,
          cache,
          _info,
        ) => invalidateFriendships(cache),
      },
    },
  }

  const cacheStorage = import.meta.client ? makeDefaultStorage() : undefined

  // `getOfflineExchange` binds a fresh in-memory store to whichever `storage`
  // it's given at call time, so this has to be re-invoked (not just reused)
  // whenever the client is rebuilt - otherwise `urqlReset` recreates the
  // `Client`s but keeps serving normalized entities from the old store.
  const buildClientOptions = () => {
    let isCacheHydrated = false
    const ssrHydrationExchanges = getSsrHydrationExchanges({
      isCacheHydrated: () => isCacheHydrated,
      ssrExchange,
    })
    const cacheExchange =
      import.meta.client && cacheStorage
        ? getOfflineExchange({
            ...graphCacheConfig,
            schema,
            storage: {
              ...cacheStorage,
              onCacheHydrated: () => {
                isCacheHydrated = true
              },
            },
          })
        : undefined

    const clientOpts: ClientOptions = {
      ...clientOptions,
      fetch: getFetchWithStatusText(
        getFetchRetryingRateLimit(clientOptions?.fetch ?? fetch),
      ),
      exchanges: [
        ...(runtimeConfig.public.vio.isInProduction ? [] : [devtoolsExchange]),
        requestPolicyExchange({}),
        ...(cacheExchange
          ? [
              ssrHydrationExchanges.skipCacheRead,
              cacheExchange,
              ssrHydrationExchanges.answerFromSsr,
            ]
          : []),
        ...(isSsr ? [ssrExchange] : []), // `ssrExchange` must be before `fetchExchange`
        fetchExchange,
      ],
      url: `${baseUrl}/api/service/postgraphile/graphql`,
    }

    return {
      clientOptions: clientOpts,
      clientOptionsTesting: {
        ...clientOpts,
        url: `${baseUrl}/api/test/service/postgraphile/graphql`,
      },
    }
  }

  const initial = buildClientOptions()
  const client = ref(createClient(initial.clientOptions))
  const clientTesting = ref(createClient(initial.clientOptionsTesting))

  const urqlResetInThisTab = async () => {
    // Drop persisted entities first so the rebuilt exchange below starts from an empty store instead of rehydrating the previous session's data.
    await cacheStorage?.clear()

    const next = buildClientOptions()
    client.value = createClient(next.clientOptions)
    clientTesting.value = createClient(next.clientOptionsTesting)
  }

  // Every tab holds its own in-memory store and writes it back to the shared storage on its next persist, so a reset that stops at the tab it was triggered in gets undone by the others.
  const resetChannel = import.meta.client
    ? new BroadcastChannel('urql-reset')
    : undefined

  resetChannel?.addEventListener('message', () => {
    void urqlResetInThisTab()
  })

  const urqlReset = async () => {
    // `postMessage` reaches the other tabs only, never the sender, so this tab still has to reset itself below.
    resetChannel?.postMessage(undefined)
    await urqlResetInThisTab()
  }

  return {
    ssrExchange,
    urql: client,
    urqlTesting: clientTesting,
    urqlCache: cacheStorage,
    urqlReset,
  }
}
