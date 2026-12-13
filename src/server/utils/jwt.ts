import { getCookie, setCookie, useRuntimeConfig } from 'nuxt/server'
import type { RequestEvent } from 'nuxt/server'

export const useJsonWebToken = async (event: RequestEvent) => {
  const { siteUrlTyped: siteUrl } = useSiteUrl()
  const jwtPublicKey = await useJwtPublicKey()

  return {
    getJwtFromCookie: (options: { name: string } = { name: JWT_COOKIE_NAME }) =>
      getCookie(event, options.name),
    setJwtCookie: ({ expires, value }: { expires: number; value?: string }) => {
      const args = getJwtCookieParameters({
        siteUrl,
      })
      setCookie(event, args.name, value || '', {
        ...args.options,
        expires: new Date(expires),
      })
    },
    verifyJwt: async <T>(jwt?: string) => {
      if (!jwt) return

      if (!jwtPublicKey) {
        throw createAppError({
          status: 500,
          statusText: 'Secret missing!',
        })
      }

      try {
        return (await verifyJwt({ jwt, jwtPublicKey })).payload as T
      } catch (error) {
        throw createAppError({
          status: 401,
          statusText: `JSON web token verification failed${error instanceof Error ? `: ${error.message}` : '.'}`,
        })
      }
    },
  }
}

export const useJwtPublicKey = async () =>
  await getJwtPublicKey({ runtimeConfig: useRuntimeConfig() })
