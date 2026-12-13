import { definePlugin } from 'nitro'
import { useRuntimeConfig } from 'nuxt/server'
import { defu } from 'defu'
import type { ModuleOptions } from 'nuxt-security'

// remove invalid `'none'`s and duplicates
export const cleanupCsp = (
  nuxtSecurityConfiguration: Partial<ModuleOptions>,
) => {
  if (
    nuxtSecurityConfiguration.headers &&
    typeof nuxtSecurityConfiguration.headers !== 'boolean' &&
    nuxtSecurityConfiguration.headers.contentSecurityPolicy
  ) {
    const csp = nuxtSecurityConfiguration.headers.contentSecurityPolicy

    for (const [key, value] of Object.entries(csp)) {
      if (!Array.isArray(value)) continue

      const valueFiltered = value.filter((x) => x !== "'none'")

      if (valueFiltered.length) {
        ;(csp as Record<string, unknown>)[key] = [...new Set(valueFiltered)]
      }
    }
  }

  return nuxtSecurityConfiguration
}

export default definePlugin((nitroApp) => {
  // TODO: remove once nuxt-security types its hooks for Nitro v3 (https://github.com/Baroshem/nuxt-security/issues/782)
  ;(
    nitroApp.hooks as unknown as {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      hook: (name: string, handler: (routeRules: any) => Promise<void>) => void
    }
  ).hook('nuxt-security:routeRules', async (routeRules) => {
    const runtimeConfig = useRuntimeConfig()
    const { siteUrlTyped: siteUrl } = useSiteUrl()

    routeRules['/**'] = cleanupCsp(
      defu(
        {
          headers: {
            contentSecurityPolicy: GET_CSP({
              siteUrl,
              runtimeConfig,
            }),
          },
        },
        routeRules['/**'],
      ),
    )
  })
})
