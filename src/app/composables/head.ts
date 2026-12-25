export const useAppLayout = () => {
  const colorMode = useColorMode()
  const siteConfig = useSiteConfig()
  const { isApp } = usePlatform()

  // app, registered on the client too, as the client would otherwise replace it with the default viewport after hydration
  if (isApp) {
    useHeadSafe({
      meta: [
        {
          content:
            'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover',
          name: 'viewport',
        },
      ],
    })
  } else {
    // Safari on iOS offers the store app in its own bar above the page, which the web app manifest's `prefer_related_applications` cannot do there
    useHeadSafe({
      meta: [{ content: 'app-id=6473071992', name: 'apple-itunes-app' }],
    })
  }

  if (import.meta.server) {
    // style
    useHeadSafe({
      bodyAttrs: {
        class: `bg-surface text-fg-1${isApp ? ' select-none' : ''}`,
      },
    })

    // favicon (https://vite-pwa-org.netlify.app/assets-generator/)
    useHeadSafe({
      link: [
        {
          href: `/favicon.ico?v=${CACHE_VERSION}`,
          rel: 'icon',
          sizes: '48x48',
        },
        {
          href: `/assets/static/favicon/favicon.svg?v=${CACHE_VERSION}`,
          rel: 'icon',
          sizes: 'any',
          type: 'image/svg+xml',
        },
        {
          href: `/assets/static/favicon/apple-touch-icon-180x180.png?v=${CACHE_VERSION}`,
          rel: 'apple-touch-icon',
        },
      ],
    })

    // seo
    useSeoMeta({
      twitterSite: SEO_META_TWITTER_SITE,
    })
  }

  if (import.meta.client) {
    // theme
    const updateThemeColor = () => {
      useSeoMeta({
        themeColor: colorMode.value === 'dark' ? THEME_COLOR_DARK : THEME_COLOR,
      })
    }
    updateThemeColor()
    watch(() => colorMode.value, updateThemeColor)
  }

  // seo
  useSeoMeta({
    titleTemplate: (title) =>
      TITLE_TEMPLATE({
        siteName: siteConfig.name || '',
        title,
      }),
  })
}

export const useHeadDefault = (
  input: Parameters<typeof useSeoMeta>[0],
  ogImageProps?: Parameters<typeof defineOgImage>[1],
) => {
  // a page whose setup resumes after an await that navigated away, like the
  // index page's redirect to the dashboard, is already unmounted: its stopped
  // scope never runs the watcher that fills `useSiteConfig`, so the site name
  // is undefined, and head entries added now would never be disposed
  if (getCurrentScope()?.active === false) return

  const { t } = useI18n({ useScope: 'global' })
  const siteConfig = useSiteConfig()

  const description =
    toValue(input.description) || (siteConfig.description as string)
  const title = TITLE_TEMPLATE({
    siteName: siteConfig.name || '',
    title: toValue(input.title)?.toString() || undefined,
  })

  useSeoMeta({
    ...(description
      ? {
          description,
          ogDescription: description,
        }
      : {}),
    ...(title ? { title, ogTitle: title } : {}),
    // `defineOgImage` adds no image tags on the client while hydrating, so the card nuxt-seo-utils infers there would replace the server's `summary_large_image` with `summary` (https://github.com/nuxt-modules/og-image/issues/791)
    twitterCard: 'summary_large_image',
    ...input,
  })
  defineOgImage(
    'Default.takumi',
    {
      // a page without a title of its own, like the home page, shows what the site is for
      title:
        title === siteConfig.name && description
          ? description
              .replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '')
              .trim()
          : title.split(' · ')[0],
      ...ogImageProps,
    },
    {
      alt: t('globalSeoOgImageAlt'), // TODO: update text
    },
  )
}
