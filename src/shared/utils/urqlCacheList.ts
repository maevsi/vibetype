import type { DocumentTypeDecoration } from '@graphql-typed-document-node/core'
import type { Cache } from '@urql/exchange-graphcache'
import type { DocumentNode } from 'graphql'

import type { FragmentType } from '~~/gql/generated'
import type { Maybe } from '~~/gql/generated/graphcache'

type RelayConnection<T> = {
  nodes: T[]
  // other queries of the same connection may read only the count, like the dashboard's preference prompt
  totalCount?: number
  // ... TODO: add other pagination fields on demand
}

type QueryData<T> = {
  [listKey: string]: RelayConnection<T>
}

export const cacheListAppend = <
  Fragment,
  FragmentRaw,
  Query extends QueryData<FragmentRaw>,
  Result,
>({
  cache,
  getItemCreated,
  listKey,
  query,
  result,
}: {
  cache: Cache
  getItemCreated: (result: Result) => Maybe<Fragment> | undefined
  listKey: keyof Query & string
  query: DocumentNode
  result: Result
}) => {
  const newNode = getItemCreated(result)
  if (!newNode) return

  cache.updateQuery<Query>({ query }, (data) => {
    const connection = data?.[listKey]
    if (!connection) return data

    return {
      ...data,
      [listKey]: {
        ...connection,
        nodes: [newNode, ...connection.nodes],
        ...(connection.totalCount === undefined
          ? {}
          : { totalCount: connection.totalCount + 1 }),
      },
    }
  })
}

export const cacheListRemove = <
  T extends { id: string } | { nodeId: string } | undefined | null,
  ListQuery extends QueryData<FragmentType<DocumentTypeDecoration<T, unknown>>>,
  MutationResult,
>({
  cache,
  getItemDeletedId,
  getItemOfList,
  listKey,
  query,
  result,
}: {
  cache: Cache
  getItemDeletedId: (result: MutationResult) => Maybe<string> | undefined
  getItemOfList: (
    fragment?: FragmentType<DocumentTypeDecoration<T, unknown>>,
  ) => { id: string } | { nodeId: string } | undefined | null
  listKey: keyof ListQuery & string
  query: DocumentNode
  result: MutationResult
}) => {
  const deletedId = getItemDeletedId(result)
  if (!deletedId) return

  cache.updateQuery<ListQuery>({ query }, (data) => {
    const connection = data?.[listKey]
    if (!connection) return data

    const nodes = connection.nodes.filter((el) => {
      const unwrapped = getItemOfList(el)
      if (!unwrapped) return true
      if ('id' in unwrapped && unwrapped.id === deletedId) return false
      if ('nodeId' in unwrapped && unwrapped.nodeId === deletedId) return false
      return true
    })

    return {
      ...data,
      [listKey]: {
        ...connection,
        nodes,
        ...(connection.totalCount === undefined
          ? {}
          : {
              totalCount:
                connection.totalCount -
                (connection.nodes.length - nodes.length),
            }),
      },
    }
  })
}

// Writes the signed-in account's favorite of an event, the only one its
// `eventFavoritesByEventId(first: 1)` can hold, into the cache. Invalidating
// the field instead leaves a gap in a non-nullable field, so graphcache
// returns the event as `null` in every cached query until the refetch
// arrives, and pages then show their missing event error
export const cacheEventFavoriteSet = ({
  cache,
  eventFavoriteRowId,
  eventId,
}: {
  cache: Cache
  eventFavoriteRowId: string | null
  eventId: string
}) => {
  const connection = cache.resolve(
    { __typename: 'Event', id: eventId },
    'eventFavoritesByEventId',
    { first: 1 },
  )
  if (typeof connection !== 'string') return

  cache.link(
    connection,
    'nodes',
    eventFavoriteRowId
      ? [{ __typename: 'EventFavorite', rowId: eventFavoriteRowId }]
      : [],
  )
}
