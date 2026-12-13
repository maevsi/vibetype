import { definePlugin } from 'nitro'
import { useRuntimeConfig } from 'nuxt/server'
import type { RequestEvent } from 'nuxt/server'

export default definePlugin(async (nitroApp) => {
  const runtimeConfig = useRuntimeConfig()
  const getServiceHref = useGetServiceHref()

  const baseUrl = getServiceHref({
    name: SITE_NAME,
  })

  // This client lives as long as the process, and a server-side ssrExchange
  // stores every query result and replays it for any later query with the
  // same variables, so without `isSsr: false` the sitemap would never change
  // until a restart
  const { urql, urqlTesting } = await getUrqlClient({
    baseUrl,
    isSsr: false,
    runtimeConfig,
  })

  nitroApp.hooks.hook('request', (event) => {
    const isTesting = useIsTesting()

    // the hook types its event as `HTTPEvent`, which lacks `context`, though the event it passes is a full one
    ;(event as RequestEvent).context.$urql = isTesting ? urqlTesting : urql
  })
})
