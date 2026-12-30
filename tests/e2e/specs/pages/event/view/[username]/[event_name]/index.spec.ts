import { expect, type Page } from '@playwright/test'

import { GTAG_COOKIE_ID } from '#src/node/static'
import {
  TESTING_ACCOUNT_USERNAME,
  TESTING_EVENT_SLUG,
} from '#src/shared/utils/testing'
import { appTest } from '#tests/e2e/fixtures/appTest'
import { getFeatureTest } from '#tests/e2e/fixtures/featureTest'
import { testOgImage, testVisualRegression } from '#tests/e2e/utils/tests'

const PAGE_PATH = `/event/view/${TESTING_ACCOUNT_USERNAME}/${TESTING_EVENT_SLUG}`

testOgImage({
  dynamic: {
    de: `/de${PAGE_PATH}`,
    en: PAGE_PATH,
  },
})

appTest.describe('address', () => {
  // clipboard permissions are a Chromium feature, which both projects run on
  appTest('copies to the clipboard', async ({ context, defaultPage }) => {
    const { page } = defaultPage

    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await defaultPage.goto(PAGE_PATH)
    await page.getByRole('button', { name: 'Copy address' }).click()

    await expect(page.getByText('The address has been copied')).toBeVisible()
    // a string expression, as the tests are type checked without the DOM library
    expect(await page.evaluate('navigator.clipboard.readText()')).toBe(
      'Vibetype, Virchowstraße 4, 34121 Kassel, Germany',
    )
  })
})

appTest.describe('link', () => {
  // a string expression, as the tests are type checked without the DOM library
  const CLICKS_QUEUED =
    "Array.from(window.dataLayer ?? [], (entry) => Array.from(entry)).filter(([, name]) => name === 'click')"
  const URL = 'https://example.com/community-meetup'

  const leave = async (defaultPage: {
    goto: (url: string) => Promise<void>
    page: Page
  }) => {
    const { page } = defaultPage

    await page.context().route(URL, (route) => route.fulfill({ body: '' }))
    // keeps test runs out of the production statistics
    await page.context().route(/\/gtag\/js|\/collect/, (route) => route.abort())
    await defaultPage.goto(PAGE_PATH)
    await page.getByRole('link', { name: URL }).click()

    const popup = page.waitForEvent('popup')
    await page.getByRole('button', { name: 'Continue' }).click()
    await popup

    return page.evaluate(CLICKS_QUEUED)
  }

  appTest(
    'reports leaving to analytics with consent',
    async ({ context, defaultPage }) => {
      await context.addCookies([
        {
          domain: 'app.localhost',
          name: 'ncc_e',
          path: '/',
          value: GTAG_COOKIE_ID,
        },
      ])

      expect(await leave(defaultPage)).toEqual([
        [
          'event',
          'click',
          { link_domain: 'example.com', link_url: URL, outbound: true },
        ],
      ])
    },
  )

  appTest(
    'does not report leaving without consent',
    async ({ defaultPage }) => {
      expect(await leave(defaultPage)).toEqual([])
    },
  )
})

appTest.describe('with data', () => {
  // one viewport suffices to notice layout changes caused by data
  appTest.skip(({ isMobile }) => isMobile)
  testVisualRegression(PAGE_PATH)
})

const featureTest = getFeatureTest(['participation'])

featureTest.describe('with participation', () => {
  // one viewport suffices to notice layout changes caused by the flagged content
  featureTest.skip(({ isMobile }) => !isMobile)
  testVisualRegression(PAGE_PATH, false, { test: featureTest })
})
