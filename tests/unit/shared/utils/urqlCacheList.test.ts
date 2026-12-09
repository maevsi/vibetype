import { createClient, fetchExchange } from '@urql/core'
import { cacheExchange } from '@urql/exchange-graphcache'
import { parse } from 'graphql'
import { describe, expect, test } from 'vitest'

import schema from '#src/gql/generated/introspection'
import {
  cacheEventFavoriteSet,
  cacheListAppend,
  cacheListRemove,
} from '#src/shared/utils/urqlCacheList'

const listQuery = parse(
  'query List { items { __typename nodes { __typename id } totalCount } }',
)
// a query that reads only the count, like the dashboard's preference prompt
const countQuery = parse('query Count { items { __typename totalCount } }')
const addMutation = parse(
  'mutation Add { add { __typename item { __typename id } } }',
)
const removeMutation = parse(
  'mutation Remove { remove { __typename deletedItemId } }',
)

const responses: Record<string, unknown> = {
  Add: {
    add: { __typename: 'AddPayload', item: { __typename: 'Item', id: '2' } },
  },
  Count: { items: { __typename: 'ItemConnection', totalCount: 1 } },
  List: {
    items: {
      __typename: 'ItemConnection',
      nodes: [{ __typename: 'Item', id: '1' }],
      totalCount: 1,
    },
  },
  Remove: { remove: { __typename: 'RemovePayload', deletedItemId: '1' } },
}
// answers each operation by its name, read from the request body
const fetch = async (_url: unknown, init?: RequestInit) =>
  Response.json({
    data: responses[JSON.parse(String(init?.body)).operationName],
  })

type MutationResult = {
  add?: { item: { id: string } }
  remove?: { deletedItemId: string }
}
const getClient = () =>
  createClient({
    exchanges: [
      cacheExchange({
        keys: {
          AddPayload: () => null,
          ItemConnection: () => null,
          RemovePayload: () => null,
        },
        updates: {
          Mutation: {
            add: (result: MutationResult, _args, cache) =>
              cacheListAppend({
                cache,
                getItemCreated: (result: MutationResult) => result.add?.item,
                listKey: 'items',
                query: listQuery,
                result,
              }),
            remove: (result: MutationResult, _args, cache) =>
              cacheListRemove({
                cache,
                getItemDeletedId: (result: MutationResult) =>
                  result.remove?.deletedItemId,
                getItemOfList: (item?: { id: string }) => item,
                listKey: 'items',
                query: listQuery,
                result,
              }),
          },
        },
      }),
      fetchExchange,
    ],
    fetch,
    preferGetMethod: false,
    url: 'http://localhost/graphql',
  })
const getCount = (client: ReturnType<typeof getClient>) =>
  client.readQuery<{ items: { totalCount: number } }>(countQuery, {})?.data
    ?.items.totalCount

describe('cache list helpers', () => {
  test('appending updates the count other queries read', async () => {
    const client = getClient()
    await client.query(listQuery, {}).toPromise()

    await client.mutation(addMutation, {}).toPromise()

    expect(getCount(client)).toBe(2)
  })

  test('removing updates the count other queries read', async () => {
    const client = getClient()
    await client.query(listQuery, {}).toPromise()

    await client.mutation(removeMutation, {}).toPromise()

    expect(getCount(client)).toBe(0)
  })
})

const guestQuery = parse(`
  query Guest {
    guestByRowId(rowId: "guest") {
      __typename
      id
      rowId
      eventByEventId {
        __typename
        id
        eventFavoritesByEventId(first: 1) {
          __typename
          nodes {
            __typename
            createdBy
            id
            rowId
          }
        }
      }
    }
  }
`)
const favoriteCreateMutation = parse(`
  mutation FavoriteCreate {
    createEventFavorite(input: { eventFavorite: { eventId: "event" } }) {
      __typename
      eventFavorite {
        __typename
        createdBy
        eventByEventId {
          __typename
          id
        }
        id
        rowId
      }
    }
  }
`)
const favoriteDeleteMutation = parse(`
  mutation FavoriteDelete {
    deleteEventFavoriteByRowId(input: { rowId: "favorite" }) {
      __typename
      eventFavorite {
        __typename
        eventByEventId {
          __typename
          id
        }
        id
        rowId
      }
    }
  }
`)
const favorite = {
  __typename: 'EventFavorite',
  createdBy: 'account',
  id: 'favorite-id',
  rowId: 'favorite',
}
const event = { __typename: 'Event', id: 'event-id' }
const getGuestResponse = (nodes: unknown[]) => ({
  guestByRowId: {
    __typename: 'Guest',
    id: 'guest-id',
    rowId: 'guest',
    eventByEventId: {
      ...event,
      eventFavoritesByEventId: { __typename: 'EventFavoriteConnection', nodes },
    },
  },
})
const getFavoriteClient = (guestResponse: unknown) => {
  const favoriteResponses: Record<string, unknown> = {
    FavoriteCreate: {
      createEventFavorite: {
        __typename: 'CreateEventFavoritePayload',
        eventFavorite: { ...favorite, eventByEventId: event },
      },
    },
    FavoriteDelete: {
      deleteEventFavoriteByRowId: {
        __typename: 'DeleteEventFavoritePayload',
        eventFavorite: { ...favorite, eventByEventId: event },
      },
    },
    Guest: guestResponse,
  }

  return createClient({
    exchanges: [
      cacheExchange({
        keys: {
          EventFavorite: (data) => (data.rowId as string | undefined) ?? null,
          Guest: (data) => (data.rowId as string | undefined) ?? null,
        },
        schema,
        updates: {
          Mutation: {
            createEventFavorite: (_result, _args, cache) =>
              cacheEventFavoriteSet({
                cache,
                eventFavoriteRowId: favorite.rowId,
                eventId: event.id,
              }),
            deleteEventFavoriteByRowId: (_result, _args, cache) =>
              cacheEventFavoriteSet({
                cache,
                eventFavoriteRowId: null,
                eventId: event.id,
              }),
          },
        },
      }),
      fetchExchange,
    ],
    fetch: async (_url: unknown, init?: RequestInit) =>
      Response.json({
        data: favoriteResponses[JSON.parse(String(init?.body)).operationName],
      }),
    preferGetMethod: false,
    url: 'http://localhost/graphql',
  })
}
type GuestData = {
  guestByRowId: {
    eventByEventId: {
      eventFavoritesByEventId: { nodes: { rowId: string }[] }
    } | null
  }
}
const getEventCached = (client: ReturnType<typeof getFavoriteClient>) =>
  client.readQuery<GuestData>(guestQuery, {})?.data?.guestByRowId.eventByEventId

// a gap in the event's non-nullable favorites would null the event in cached
// queries until a refetch, which pages show as a missing event
describe('event favorite cache', () => {
  test('saving keeps the event and holds the favorite', async () => {
    const client = getFavoriteClient(getGuestResponse([]))
    await client.query(guestQuery, {}).toPromise()

    await client.mutation(favoriteCreateMutation, {}).toPromise()

    expect(
      getEventCached(client)?.eventFavoritesByEventId.nodes.map(
        (node) => node.rowId,
      ),
    ).toEqual(['favorite'])
  })

  test('unsaving keeps the event and empties the favorites', async () => {
    const client = getFavoriteClient(getGuestResponse([favorite]))
    await client.query(guestQuery, {}).toPromise()

    await client.mutation(favoriteDeleteMutation, {}).toPromise()

    expect(getEventCached(client)?.eventFavoritesByEventId.nodes).toEqual([])
  })
})
