import type { DefineNuxtConfig } from 'nuxt/config'

import {
  CSRF_HEADER_NAME,
  IS_IN_PRODUCTION,
  NUXT_PUBLIC_SENTRY_HOST,
  NUXT_PUBLIC_SENTRY_PROJECT_ID,
  NUXT_PUBLIC_SENTRY_PROJECT_PUBLIC_KEY,
  SITE_URL_TYPED,
  getIsSecure,
} from '../../node/static/index.ts'

export const securityConfig: ReturnType<DefineNuxtConfig> = {
  cspPresets: {
    presets: {
      cloudflare: IS_IN_PRODUCTION,
      googleAnalytics: true, // loaded through `@nuxt/scripts`, which the module does not detect
    },
    sentry: {
      dsn: `https://${NUXT_PUBLIC_SENTRY_PROJECT_PUBLIC_KEY}@${NUXT_PUBLIC_SENTRY_HOST}/${NUXT_PUBLIC_SENTRY_PROJECT_ID}`,
      replay: true,
    },
  },
  security: {
    csrf: {
      addCsrfTokenToEventCtx: true,
      cookie: {
        httpOnly: true,
        sameSite: 'strict',
        secure: getIsSecure({ siteUrl: SITE_URL_TYPED }),
      },
      headerName: CSRF_HEADER_NAME,
      https: getIsSecure({ siteUrl: SITE_URL_TYPED }),
      methodsToProtect: ['DELETE', 'PATCH', 'POST', 'PUT'], // the default leaves out `DELETE`, which would let other sites sign visitors out
    },
    headers: {
      contentSecurityPolicy: {
        'base-uri': ["'none'"], // does not fallback to `default-src`
        'child-src': false as const,
        'connect-src': false as const,
        'default-src': ["'none'"],
        'font-src': false as const,
        'form-action': ["'none'"], // does not fallback to `default-src`
        'frame-ancestors': ["'none'"], // does not fallback to `default-src`
        'frame-src': false as const,
        'img-src': false as const,
        'manifest-src': false as const,
        'media-src': false as const,
        'object-src': false as const,
        'prefetch-src': false as const,
        'report-to': false as const,
        'trusted-types': false as const,
        'report-uri': false as const,
        'require-trusted-types-for': false as const,
        sandbox: false as const,
        'script-src': false as const,
        'script-src-attr': false as const,
        'script-src-elem': false as const,
        'style-src': false as const,
        'style-src-attr': false as const,
        'style-src-elem': false as const,
        'upgrade-insecure-requests': false, // TODO: when tests run on https, set to `process.env.NODE_ENV === 'production'` or `true`
        'worker-src': false as const,
      },
      permissionsPolicy: {
        camera: ['self'], // can't be set per route and must be set globally as users can navigate routes client side
        geolocation: ['self'], // the location picker asks for the current position
        'web-share': ['self'], // the default `()` makes `navigator.share` reject, so events could only be shared by copying their link
      },
      xXSSProtection: '1; mode=block', // TODO: set back to `0` once CSP does not use `unsafe-*` anymore (https://github.com/maevsi/vibetype/issues/1047)
    },
    rateLimiter: false, // done by the reverse proxy, which sees the client ip
    ssg: {
      hashStyles: true,
    },
    strict: true,
    xssValidator: false, // answers any request containing `<` or `>` with a 400, which blocks passwords and other free text using these characters; markup is sanitized where it is rendered instead
  },
}
