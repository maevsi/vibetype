import { expect, type Page } from '@playwright/test'

import {
  TESTING_ACCOUNT_PASSWORD,
  TESTING_ACCOUNT_USERNAME,
} from '#src/shared/utils/testing'
import { appTest } from '#tests/e2e/fixtures/appTest'

// The testing backend answers the GraphQL operations, so no database is needed.
// The Turnstile script is replaced, as these flows test authentication, not the captcha.
const TURNSTILE_SCRIPT = `window.turnstile = {
  remove: () => {},
  render: (element, { callback }) => {
    callback('XXXX.DUMMY.TOKEN.XXXX')
    window.isTurnstileTokenIssued = true
    return 'widget'
  },
  reset: () => {},
}`

const goto = async ({
  defaultPage,
  path,
}: {
  defaultPage: { goto: (url: string) => Promise<void>; page: Page }
  path: string
}) => {
  await defaultPage.page.route(
    'https://challenges.cloudflare.com/turnstile/v0/api.js',
    (route) =>
      route.fulfill({ body: TURNSTILE_SCRIPT, contentType: 'text/javascript' }),
  )
  await defaultPage.goto(path)
}

const waitForTurnstileToken = (page: Page) =>
  page.waitForFunction(
    () =>
      (globalThis as { isTurnstileTokenIssued?: boolean })
        .isTurnstileTokenIssued,
  )

const signIn = async ({ page, password }: { page: Page; password: string }) => {
  await waitForTurnstileToken(page)
  await page
    .getByRole('textbox', { name: 'Email or username' })
    .fill(TESTING_ACCOUNT_USERNAME)
  await page.getByRole('textbox', { name: 'Enter password' }).fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

const registerUntilUsername = async (page: Page) => {
  await page.getByPlaceholder('Enter your email').fill('new@example.com')
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Continue' }).click()

  await waitForTurnstileToken(page)
  await page
    .getByPlaceholder('Password', { exact: true })
    .fill('a-long-and-unpredictable-passphrase')
  await page
    .getByPlaceholder('Confirm password')
    .fill('a-long-and-unpredictable-passphrase')
  await page.getByRole('button', { name: 'Save password' }).click()
}

appTest.describe('authentication', () => {
  appTest.skip(
    process.env.VIO_SERVER === 'static',
    'static builds have no server api',
  )

  appTest('signs in with correct credentials', async ({ defaultPage }) => {
    await goto({ defaultPage, path: '/session/create' })
    await signIn({ page: defaultPage.page, password: TESTING_ACCOUNT_PASSWORD })

    await expect(defaultPage.page).toHaveURL(/\/dashboard$/)
    await expect(
      defaultPage.page.getByRole('link', { name: /Events$/ }),
    ).toBeVisible()
    await expect(
      defaultPage.page.getByRole('button', { name: 'Back', exact: true }),
    ).toHaveCount(0)
  })

  appTest(
    'returns from the sign-in page with the back button',
    async ({ defaultPage }) => {
      await goto({ defaultPage, path: '/discover' })
      await defaultPage.page.getByRole('link', { name: 'Sign in' }).click()
      await expect(defaultPage.page).toHaveURL(/\/session\/create$/)

      await defaultPage.page
        .getByRole('button', { name: 'Back', exact: true })
        .click()
      await expect(defaultPage.page).toHaveURL(/\/discover$/)
    },
  )

  appTest('opens the dashboard when signed in', async ({ defaultPage }) => {
    await goto({ defaultPage, path: '/session/create' })
    await signIn({ page: defaultPage.page, password: TESTING_ACCOUNT_PASSWORD })
    await expect(defaultPage.page).toHaveURL(/\/dashboard$/)

    // the pwa manifest's `start_url` carries `?source=pwa`
    for (const path of ['/', '/?source=pwa']) {
      const response = await defaultPage.page.request.get(path, {
        maxRedirects: 0,
      })

      expect(response.status()).toBe(302)
      expect(response.headers().location).toMatch(/\/dashboard$/)
    }
  })

  appTest('rejects incorrect credentials', async ({ defaultPage }) => {
    await goto({ defaultPage, path: '/session/create' })
    await signIn({ page: defaultPage.page, password: 'incorrect-password' })

    const { page } = defaultPage

    await expect(page.getByRole('alert')).toHaveText(
      'Your email address, username or password is wrong.',
    )
    await expect(page.getByPlaceholder('Enter password')).toHaveValue('')
    await expect(
      page.getByRole('button', { name: 'Back to sign-in' }),
    ).toBeHidden()
  })

  appTest('registers an account', async ({ defaultPage }) => {
    const { page } = defaultPage

    await goto({ defaultPage, path: '/account/create' })
    await registerUntilUsername(page)

    await page.getByPlaceholder('Username').fill('e2e-new-account')
    await page.getByRole('button', { name: 'Continue' }).click()

    await page.getByRole('button', { name: 'Pick a date' }).click()
    await expect(
      page.getByRole('combobox', { name: 'Select year' }),
    ).toContainText(String(new Date().getFullYear() - 20))
    await page.getByRole('combobox', { name: 'Select year' }).click()
    await page.getByRole('option', { name: '1990' }).click()
    // the trigger also reads "November 15, 1990" on the 15th, so match the calendar cell's weekday prefix
    // the picker preselects today's month and day, and clicking a selected cell deselects it (reka-ui)
    const day = page.getByRole('button', { name: /^\w+, \w+ 15, 1990$/ })
    if ((await day.getAttribute('data-selected')) !== 'true') await day.click()
    // the calendar popover stays open after picking a date and covers the button below
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Confirm age' }).click()

    await expect(
      page.getByText('Check your inbox for a verification link'),
    ).toBeVisible()
  })

  appTest(
    'requests a password reset with a turnstile token',
    async ({ defaultPage }) => {
      const { page } = defaultPage

      await goto({ defaultPage, path: '/account/password/reset/request' })
      await waitForTurnstileToken(page)
      await page
        .getByRole('textbox', { name: 'Email address' })
        .fill('reset@example.com')

      const request = page.waitForRequest((request) =>
        Boolean(request.postData()?.includes('AccountPasswordResetRequest')),
      )
      await page.getByRole('button', { name: 'Send reset link' }).click()

      expect((await request).headers()['x-turnstile-key']).toBe(
        'XXXX.DUMMY.TOKEN.XXXX',
      )
      await expect(
        page.getByRole('heading', {
          level: 2,
          name: 'Check your inbox for a reset link',
        }),
      ).toBeVisible()
    },
  )

  appTest('rejects a taken username', async ({ defaultPage }) => {
    const { page } = defaultPage

    await goto({ defaultPage, path: '/account/create' })
    await registerUntilUsername(page)

    await page.getByPlaceholder('Username').fill(TESTING_ACCOUNT_USERNAME)
    await page.getByRole('button', { name: 'Continue' }).click()

    await expect(page.getByText('This username is already taken')).toBeVisible()
  })
})
