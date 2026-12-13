import { defineCachedHandler } from 'nitro/cache'
import type { RequestEvent } from 'nuxt/server'
import type { SitemapUrl } from '#sitemap/types'

import { graphql } from '~~/gql/generated'

export const accountsSitemapQuery = graphql(`
  query AccountsSitemap($after: Cursor, $first: Int!) {
    accountSearch(after: $after, first: $first, query: "") {
      nodes {
        username
      }
      pageInfo {
        endCursor
        hasNextPage
      }
    }
  }
`)

const toSitemapUrl = (loc: string): SitemapUrl => ({
  loc,
  _i18nTransform: true,
})

// This request carries no token, so it runs signed out, and signed out an
// empty search returns exactly the accounts that opted in to being
// discoverable, which are the only ones the sitemap may list.
const fetchAccountSitemapUrls = async (
  event: RequestEvent,
): Promise<SitemapUrl[]> => {
  const urls: SitemapUrl[] = []
  let after: string | null | undefined

  do {
    const result = await event.context.$urql.value
      .query(accountsSitemapQuery, { after, first: ITEMS_PER_PAGE_LARGE })
      .toPromise()

    if (result.error) throw result.error

    // Postgraphile returns `null` here (not an empty connection) when the
    // requester can't see any rows, e.g. a database with no accounts yet -
    // that's a normal empty state, not a failure.
    const connection = result.data?.accountSearch

    for (const node of connection?.nodes ?? []) {
      urls.push(toSitemapUrl(`/account/view/${node.username}`))
    }

    if (connection?.pageInfo.hasNextPage && !connection.pageInfo.endCursor) {
      throw new Error('AccountsSitemap: missing endCursor for next page')
    }

    after = connection?.pageInfo.hasNextPage
      ? connection.pageInfo.endCursor
      : undefined
  } while (after)

  return urls
}

// Accounts are stored in the database and change independently of deploys, so
// they're resolved by this source at runtime instead of being baked into the
// sitemap at build time. Cached independently of and longer than the sitemap
// module's own cache to avoid re-querying the backend on every crawl.
export default defineCachedHandler(fetchAccountSitemapUrls, {
  getKey: () => 'urls',
  maxAge: 60 * 60 * 24,
  name: 'sitemap-accounts',
})
