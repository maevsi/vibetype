import { expect, type Page } from '@playwright/test'
import { withoutTrailingSlash } from 'ufo'

import { TESTING_COOKIE_NAME } from '#src/node/static'
import { appTest } from '#tests/e2e/fixtures/appTest'
import { PAGE_READY, SITE_URL, TIMEOUT } from '#tests/e2e/utils/constants'

export const testMetadata = async ({
  page,
  path,
  title,
}: {
  page: Page
  path: string
  title: string
}) => {
  const meta = [
    {
      tag: 'html',
      attributes: [
        { key: 'dir', value: 'ltr' },
        { key: 'lang', value: 'en' },
      ],
    },
    {
      tag: 'meta',
      attributes: [
        {
          key: 'charset',
          value: 'utf-8',
        },
      ],
    },
    {
      tag: 'meta',
      attributes: [
        {
          key: 'name',
          value: 'viewport',
        },
        { key: 'content', value: 'width=device-width, initial-scale=1' },
      ],
    },
    {
      tag: 'meta',
      attributes: [
        {
          key: 'property',
          value: 'og:image',
        },
        // content is checked below
      ],
    },
    {
      tag: 'meta',
      attributes: [
        {
          key: 'property',
          value: 'og:image:type',
        },
        {
          key: 'content',
          value: 'image/png',
        },
      ],
    },
    {
      tag: 'meta',
      attributes: [
        {
          key: 'name',
          value: 'twitter:card',
        },
        { key: 'content', value: 'summary_large_image' },
      ],
    },
    {
      tag: 'meta',
      attributes: [
        {
          key: 'property',
          value: 'og:image:width',
        },
        { key: 'content', value: '1200' },
      ],
    },
    {
      tag: 'meta',
      attributes: [
        {
          key: 'property',
          value: 'og:image:height',
        },
        { key: 'content', value: '630' },
      ],
    },
    {
      tag: 'meta',
      attributes: [
        {
          key: 'property',
          value: 'og:image:alt',
        },
        { key: 'content', value: "VIBETYPE's logo." },
      ],
    },
    {
      tag: 'link',
      attributes: [
        {
          key: 'rel',
          value: 'icon',
        },
        {
          key: 'href',
          value: '/favicon.ico?v=9Th9y78ype',
        },
        {
          key: 'sizes',
          value: '48x48',
        },
      ],
    },
    {
      tag: 'link',
      attributes: [
        {
          key: 'rel',
          value: 'icon',
        },
        {
          key: 'href',
          value: '/assets/static/favicon/favicon.svg?v=9Th9y78ype',
        },
        {
          key: 'sizes',
          value: 'any',
        },
        {
          key: 'type',
          value: 'image/svg+xml',
        },
      ],
    },
    {
      tag: 'link',
      attributes: [
        {
          key: 'rel',
          value: 'apple-touch-icon',
        },
        {
          key: 'href',
          value:
            '/assets/static/favicon/apple-touch-icon-180x180.png?v=9Th9y78ype',
        },
      ],
    },
    {
      tag: 'meta',
      attributes: [
        {
          key: 'property',
          value: 'og:type',
        },
        { key: 'content', value: 'website' },
      ],
    },
    {
      tag: 'link',
      attributes: [
        {
          key: 'rel',
          value: 'canonical',
        },
        {
          key: 'href',
          value: withoutTrailingSlash(`${SITE_URL}${path}`),
        },
      ],
    },
    {
      tag: 'meta',
      attributes: [
        {
          key: 'name',
          value: 'robots',
        },
        {
          key: 'content',
          value:
            process.env.VIO_SERVER === 'development'
              ? 'noindex, nofollow'
              : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
        },
      ],
    },
    {
      tag: 'link',
      attributes: [
        {
          key: 'href',
          value: withoutTrailingSlash(`${SITE_URL}${path}`),
        },
        {
          key: 'hreflang',
          value: 'en',
        },
        {
          key: 'rel',
          value: 'alternate',
        },
      ],
    },
    {
      tag: 'link',
      attributes: [
        {
          key: 'href',
          value: withoutTrailingSlash(`${SITE_URL}/de${path}`),
        },
        {
          key: 'hreflang',
          value: 'de',
        },
        {
          key: 'rel',
          value: 'alternate',
        },
      ],
    },
    {
      tag: 'link',
      attributes: [
        {
          key: 'href',
          value: withoutTrailingSlash(`${SITE_URL}${path}`),
        },
        {
          key: 'hreflang',
          value: 'x-default',
        },
        {
          key: 'rel',
          value: 'alternate',
        },
      ],
    },
    {
      tag: 'meta',
      attributes: [
        {
          key: 'property',
          value: 'og:url',
        },
        {
          key: 'content',
          value: withoutTrailingSlash(`${SITE_URL}${path}`),
        },
      ],
    },
    {
      tag: 'meta',
      attributes: [
        {
          key: 'property',
          value: 'og:locale',
        },
        { key: 'content', value: 'en' },
      ],
    },
    {
      tag: 'meta',
      attributes: [
        {
          key: 'property',
          value: 'og:locale:alternate',
        },
        { key: 'content', value: 'de' },
      ],
    },
    {
      tag: 'meta',
      attributes: [
        {
          key: 'name',
          value: 'theme-color',
        },
        { key: 'content', value: '#ffffff' },
      ],
      // the color mode is only known on the client, see `useAppLayout`
      isClientOnly: true,
    },
    {
      tag: 'meta',
      attributes: [
        {
          key: 'name',
          value: 'description',
        },
        { key: 'content', value: 'Find events, guests and friends 💙❤️💚' },
      ],
    },
    {
      tag: 'meta',
      attributes: [
        {
          key: 'property',
          value: 'og:description',
        },
        { key: 'content', value: 'Find events, guests and friends 💙❤️💚' },
      ],
    },
    {
      tag: 'meta',
      attributes: [
        {
          key: 'property',
          value: 'og:title',
        },
        { key: 'content', value: title },
      ],
    },
    {
      tag: 'meta',
      attributes: [
        {
          key: 'property',
          value: 'og:site_name',
        },
        { key: 'content', value: 'Vibetype' },
      ],
    },
    {
      tag: 'meta',
      attributes: [
        {
          key: 'name',
          value: 'twitter:site',
        },
        { key: 'content', value: '@maev_si' },
      ],
    },
    {
      tag: 'script',
      attributes: [
        {
          key: 'data-hid',
          value: 'schema-org-graph',
        },
        { key: 'type', value: 'application/ld+json' },
      ],
    },
  ]

  const expectMeta = async (target: Page, { isServer = false } = {}) => {
    expect(await target.title()).toStrictEqual(title)

    for (const object of meta) {
      if (isServer && 'isClientOnly' in object) continue

      await expect(
        target.locator(
          object.tag +
            object.attributes
              ?.map((attribute) => `[${attribute.key}="${attribute.value}"]`)
              .join(''),
        ),
      ).toBeAttached()
    }
  }

  // crawlers read the server's html without running scripts, while the hydrated head can still differ from it, so both are checked
  const serverContext = await page.context().browser()!.newContext({
    baseURL: SITE_URL,
    ignoreHTTPSErrors: true,
    javaScriptEnabled: false,
  })
  const serverPage = await serverContext.newPage()
  await serverPage.goto(path)
  await expectMeta(serverPage, { isServer: true })
  await serverContext.close()

  await page.goto(path)
  await PAGE_READY({ page })
  await expectMeta(page)

  expect(
    await page.locator('script[data-hid="schema-org-graph"]').innerText(),
  ).toMatchSnapshot(
    `schema-org-graph-${process.env.VIO_SERVER || 'development'}.json`,
  )

  // if (process.env.VIO_SERVER === 'static') {
  //   expect(
  //     await page
  //       .locator('meta[http-equiv="Content-Security-Policy"]')
  //       .innerText(),
  //   ).toMatchSnapshot(`content-security-policy.txt`)
  // }

  const ogImageContent = await page
    .locator('meta[property="og:image"]')
    .getAttribute('content')
  expect(ogImageContent).toBeTruthy()
  expect(ogImageContent?.startsWith(SITE_URL)).toBeTruthy()
  expect(ogImageContent).toMatch(/(\/_og\/[ds]\/).+\.png$/)

  // X reads the image from the Open Graph tags, so the mirrored Twitter image
  // tags are turned off
  await expect(page.locator('meta[name^="twitter:image"]')).toHaveCount(0)
}

// the og image's url is signed with the app secret, so it cannot be hardcoded here - it is read from the page's og:image tag instead
export const testOgImage = (paths: {
  static?: { en: string; de: string }
  dynamic?: { en: string; de: string }
}) =>
  appTest.describe('visual regression', () => {
    appTest('generates the open graph image', async ({ page }) => {
      const isStaticServer = process.env.VIO_SERVER === 'static'
      const serverPaths = isStaticServer ? paths.static : paths.dynamic

      if (!serverPaths) {
        throw new Error(
          isStaticServer
            ? 'Static paths must be provided for static server tests'
            : 'Dynamic paths must be provided for dynamic server tests',
        )
      }

      for (const path of [serverPaths.en, serverPaths.de]) {
        await page.goto(path)

        const ogImageUrl = await page
          .locator('meta[property="og:image"]')
          .getAttribute('content')

        if (!ogImageUrl) throw new Error('The og:image url is not given.')

        await page.goto(ogImageUrl)
        await expect(page).toHaveScreenshot()
      }
    })
  })

export const testPageLoad = (url: string, status = 200) =>
  appTest.describe('page load', () => {
    appTest('loads the page successfully', async ({ request }) => {
      const resp = await request.get(url, {
        headers: {
          Cookie: `${TESTING_COOKIE_NAME}=true`,
        },
      })
      expect(resp.status()).toBe(status)
    })
  })

export const testVisualRegression = (
  url: string,
  plain?: boolean,
  {
    fullPage,
    test = appTest,
  }: { fullPage?: boolean; test?: typeof appTest } = {},
) =>
  test.describe('visual regression', () => {
    test('looks as before', async ({ defaultPage, page }) => {
      await (plain ? page : defaultPage).goto(url)

      const pageScreenshot = plain ? page : defaultPage.page
      await expect(pageScreenshot).toHaveScreenshot({
        fullPage,
        // map tiles load over the network, so whether a screenshot catches them is down to timing
        mask: [pageScreenshot.locator('.leaflet-container')],
        timeout: TIMEOUT,
      })
    })
  })

// urql sends short queries as `GET` requests with the document in the URL and everything else as `POST` requests with the operation's name in the body
export const waitForGraphqlOperation = (page: Page, operationName: string) =>
  page.waitForRequest((request) => {
    const { pathname, searchParams } = new URL(request.url())

    if (!pathname.endsWith('/graphql')) return false

    if (request.method() === 'POST') {
      try {
        return request.postDataJSON()?.operationName === operationName
      } catch {
        return false
      }
    }

    return new RegExp(`^\\s*(query|mutation) ${operationName}\\b`).test(
      searchParams.get('query') ?? '',
    )
  })
