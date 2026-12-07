import { createClient, fetchExchange } from '@urql/core'
import { cacheExchange } from '@urql/exchange-graphcache'
import { parse } from 'graphql'
import { describe, expect, test } from 'vitest'

import {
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
