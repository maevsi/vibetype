import tailwindcss from '@tailwindcss/vite'
import { createResolver } from 'nuxt/kit'
import type {
  ModuleOptions as SecurityModuleOptions,
  NuxtSecurityRouteRules,
} from 'nuxt-security'
import IconsResolver from 'unplugin-icons/resolver'
import Icons from 'unplugin-icons/vite'
import Components from 'unplugin-vue-components/vite'
import { z } from 'zod'

import { modulesConfig } from './config/modules/index.ts'
import { environmentsConfig } from './config/environments/index.ts'

import { iconCollectionOptimization } from './node/index.ts'
import {
  EVENT_INGEST_IMAGE_REQUEST_SIZE_MAXIMUM,
  GTAG_MEASUREMENT_ID,
  IS_IN_FRONTEND_DEVELOPMENT,
  IS_NITRO_OPENAPI_ENABLED,
  NUXT_PUBLIC_SENTRY_HOST,
  NUXT_PUBLIC_SENTRY_LOGS_ENABLE,
  NUXT_PUBLIC_SENTRY_PROFILE_SESSION_SAMPLE_RATE,
  NUXT_PUBLIC_SENTRY_PROJECT_ID,
  NUXT_PUBLIC_SENTRY_PROJECT_PUBLIC_KEY,
  NUXT_PUBLIC_VIO_ENVIRONMENT,
  PRODUCTION_HOST,
  SITE_NAME,
  SITE_URL,
} from './node/static/index.ts'

// TODO: let this error in "eslint (compat/compat)"" (https://github.com/DefinitelyTyped/DefinitelyTyped/issues/55519)
// setImmediate(() => {})

const { resolve } = createResolver(import.meta.url)

export default defineNuxtConfig({
  app: {
    // the client only `/offline` shell renders no page head on the server, so this is its title until the client takes over
    head: {
      title: 'Vibetype',
    },
  },
  compatibilityDate: '2025-07-20',
  css: ['~/assets/css/app.css'],
  experimental: {
    defaults: {
      navigateTo: {
        noopener: true,
      },
    },
    early404: true,
    extractSerializablePageMeta: true,
    inlineErrorRendering: true,
    inlineRouteRules: true,
    navigateToEarlyReturn: true,
    nitroAutoImports: true, // TODO: import server utilities explicitly from `nuxt/server` once on Nitro v3 (https://nuxt.com/docs/getting-started/upgrade#server-auto-imports-are-now-opt-in)
    prefetchPreloadTags: true,
    prerenderErrorPages: true,
    routeTypedFetch: true,
    staticRoutes: true,
    strictRouteTypes: true,
    typedPages: true,
    typescriptPlugin: true,
    viteEnvironmentApi: true,
    watcher: 'builder',
  },
  future: {
    compatibilityVersion: 5,
  },
  modules: [
    '@comark/vue',
    '@dargmuesli/nuxt-cookie-control',
    // '@nuxt/a11y',
    '@nuxt/eslint',
    '@nuxt/fonts',
    '@nuxt/scripts',
    '@nuxtjs/color-mode',
    '@nuxtjs/html-validator',
    '@nuxtjs/i18n',
    '@nuxtjs/seo',
    '@nuxt/content', // most come after `@nuxtjs/seo`
    '@nuxtjs/turnstile',
    '@pinia/nuxt',
    '@sentry/nuxt/module',
    '@vite-pwa/nuxt',
    'nuxt-email-renderer',
    'shadcn-nuxt',
    'nuxt-security',
  ],
  nitro: {
    compressPublicAssets: true,
    experimental: {
      asyncContext: true,
      openAPI: IS_NITRO_OPENAPI_ENABLED,
    },
    serverAssets: [
      {
        // bundled, as the server build does not trace font files in `node_modules`
        baseName: 'raleway',
        dir: resolve('./node_modules/@fontsource-variable/raleway/files'),
        pattern: 'raleway-latin*-wght-normal.woff2',
      },
    ],
    traceDeps: ['jsdom', 'svgo'], // bundled, they fail to load their own files at startup, like svgo's csso and css-tree their json data (https://github.com/csstree/csstree/issues/314, https://github.com/nitrojs/nitro/issues/5257) // TODO: remove once they import their data statically or Nitro traces them
  },
  routeRules: {
    '/**': {
      headers: { 'Document-Policy': 'js-profiling' }, // Sentry's browser profiling (currently supported for Chromium-based browsers)
    },
    '/.well-known/apple-app-site-association': {
      headers: { 'Content-Type': 'application/json' },
    },
    '/__nuxt_content/content/query': {
      csurf: { enabled: false }, // Nitro v3 reads `csurf: false` as unsetting the rule, which would enable the check again
    },
    '/api/model/event/ical': {
      csurf: { enabled: false },
    },
    '/api/model/event/ingest/image': {
      security: {
        requestSizeLimiter: {
          maxRequestSizeInBytes: EVENT_INGEST_IMAGE_REQUEST_SIZE_MAXIMUM, // the default of 2 MB answers larger posters with 413
        },
      },
    },
    '/api/internal/service/tusd': {
      csurf: { enabled: false }, // tusd's http hooks carry no csrf token
    },
    '/api/service/aws/ses': {
      csurf: { enabled: false }, // called by AWS SNS, authenticated by signature
    },
    '/api/service/firebase/notification': {
      csurf: { enabled: false }, // called by services, authenticated by secret
    },
    '/contact/**': {
      robots: false, // pages for signed-in users only have nothing for search engines to index
    },
    '/dashboard': {
      robots: false,
    },
    '/early-bird/create': {
      robots: false,
    },
    '/early-bird/leave': {
      robots: false,
    },
    '/event/create': {
      robots: false,
    },
    '/event/ingest/**': {
      robots: false,
    },
    '/notification': {
      robots: false,
    },
    '/upload/**': {
      robots: false,
    },
  },
  router: {
    options: {
      sensitive: true,
    },
  },
  runtimeConfig: {
    public: {
      [SITE_NAME]: {
        email: {
          // TODO(major): remove deprecated `limit24h` in the next major version
          limit24h: '150',
          rateLimit: {
            perDay: '', // falls back to the deprecated `limit24h`, then to `MAEVSI_EMAIL_RATE_LIMIT_PER_DAY`
            perSecond: '14',
          },
        },
        upload: {
          sizeMax: z.number().int().positive().default(10485760), // bytes, set from tusd's `TUSD_MAX_SIZE` in the stack so the client rejects what tusd would
        },
      },
      gtag: {
        id: GTAG_MEASUREMENT_ID,
      },
      i18n: {
        baseUrl: SITE_URL,
      },
      sentry: {
        enabled: false, // set through `NUXT_PUBLIC_SENTRY_ENABLED` by deployments only, as a local production build would report to Sentry otherwise
        // the flags mirror the integrations and the client security reporting, so each of them can be turned off without a code change
        features: {
          consoleCapture: true,
          pinia: true,
          profiling: true,
          replay: true,
          securityHeaders: true,
          userTracking: true,
        },
        host: NUXT_PUBLIC_SENTRY_HOST,
        logs: {
          enable: NUXT_PUBLIC_SENTRY_LOGS_ENABLE,
        },
        profile: {
          sessionSampleRate: NUXT_PUBLIC_SENTRY_PROFILE_SESSION_SAMPLE_RATE,
        },
        project: {
          id: NUXT_PUBLIC_SENTRY_PROJECT_ID,
          publicKey: NUXT_PUBLIC_SENTRY_PROJECT_PUBLIC_KEY,
        },
        replays: {
          onError: {
            sampleRate: 1.0,
          },
          session: {
            sampleRate: 0.0,
          },
        },
      },
      vio: {
        auth: {
          jwt: {
            publicKey: '',
          },
        },
        environment: NUXT_PUBLIC_VIO_ENVIRONMENT,
        isTesting: false,
        stagingHost: IS_IN_FRONTEND_DEVELOPMENT ? PRODUCTION_HOST : undefined,
      },
    },
    [SITE_NAME]: {
      api: {
        notification: {
          secret: '',
        },
      },
      email: {
        sns: {
          topicArn: '', // the topic SES publishes bounces and complaints to, set through `NUXT_VIBETYPE_EMAIL_SNS_TOPIC_ARN`
        },
      },
      kafka: {
        brokers: 'redpanda:9092',
      },
      nominatim: {
        url: 'https://nominatim.openstreetmap.org', // set through `NUXT_VIBETYPE_NOMINATIM_URL` to switch the geocoding service
      },
      openai: {
        apiKey: '',
      },
      redis: {
        url: 'redis://redis:6379',
      },
      upload: {
        s3: {
          endpoint: '', // tusd's `-s3-endpoint`, as uploaded images are read from its bucket for moderation
          region: 'eu-central-1',
        },
      },
      zammad: {
        apiToken: undefined,
        groupId: 1,
        url: undefined,
      },
    },
  },
  sourcemap: true,
  tracingChannel: true,
  typescript: {
    appTsConfig: {
      vueCompilerOptions: {
        htmlAttributes: [], // https://github.com/johnsoncodehk/volar/issues/1970#issuecomment-1276994634
      },
    },
    nodeTsConfig: {
      include: [
        resolve('./.config'),
        resolve('./config'),
        resolve('./node'),
        resolve('./sentry.server.config.ts'),
      ],
    },
    tsConfig: {
      compilerOptions: {
        allowImportingTsExtensions: true,
      },
    },
    typeCheck: 'dev', // shows type errors in the development error badge, while ci type checks through `lint:ts`
  },
  vite: {
    optimizeDeps: {
      include: [
        '@dargmuesli/nuxt-cookie-control/runtime/types.js',
        '@http-util/status-i18n',
        '@internationalized/date',
        '@intlify/core-base',
        '@intlify/shared',
        '@lucide/vue',
        '@sentry/nuxt',
        '@tanstack/vue-form',
        '@tiptap/extension-text-align',
        '@tiptap/starter-kit',
        '@tiptap/vue-3',
        '@unhead/schema-org/vue',
        '@urql/core',
        '@urql/devtools',
        '@urql/exchange-graphcache',
        '@urql/exchange-graphcache/default-storage',
        '@urql/exchange-graphcache/extras',
        '@urql/exchange-request-policy',
        '@urql/vue',
        '@vueuse/core',
        '@zxcvbn-ts/core',
        '@zxcvbn-ts/language-common',
        '@zxcvbn-ts/language-de',
        '@zxcvbn-ts/language-en',
        'class-variance-authority',
        'clsx',
        'comark',
        'css-element-queries',
        'downloadjs',
        'firebase/app',
        'firebase/messaging',
        'firebase/messaging/sw',
        'html-to-text',
        'isomorphic-dompurify',
        'jose',
        'js-confetti',
        'leaflet',
        'leaflet-geosearch',
        'libphonenumber-js/min',
        'lodash-es',
        'pretty-bytes',
        'qrcode.vue',
        'reka-ui',
        'reka-ui/date',
        'seedrandom',
        'slugify',
        'tailwind-merge',
        'tailwindcss/colors',
        'tus-js-client',
        'ua-parser-js',
        'vaul-vue',
        'vue-advanced-cropper',
        'vue-qrcode-reader',
        'vue-sonner',
        'zod',
        'zod/locales',
      ],
    },
    plugins: [
      Components({
        dts: '../.nuxt/components-icons.d.ts',
        resolvers: [
          IconsResolver({
            customCollections: [SITE_NAME, `${SITE_NAME}-colored`],
          }),
        ],
      }),
      Icons({
        customCollections: {
          [SITE_NAME]: iconCollectionOptimization({}),
          [`${SITE_NAME}-colored`]: iconCollectionOptimization({
            isColored: true,
          }),
        },
        scale: 1.5,
      }),
      tailwindcss(),
    ],
  },
  ...modulesConfig,
  ...environmentsConfig,
})

// both modules type their route rules for Nitro v2 only // TODO: remove once they type them for Nitro v3 (https://github.com/Morgbn/nuxt-csurf/issues/68, https://github.com/Baroshem/nuxt-security/issues/782)
declare module 'nitro/types' {
  interface RouteRuleConfig {
    csurf?: Partial<Exclude<SecurityModuleOptions['csrf'], boolean>> | false
    security?: NuxtSecurityRouteRules
  }
}
