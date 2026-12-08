import { expect } from '@playwright/test'

import { TESTING_ACCOUNT_USERNAME } from '#src/shared/utils/testing'
import { appTest } from '#tests/e2e/fixtures/appTest'
import { authenticatedTest } from '#tests/e2e/fixtures/authenticatedTest'
import { getFeatureTest } from '#tests/e2e/fixtures/featureTest'

const BACK = { exact: true, name: 'Back' } as const

appTest.describe('sign-in gate', () => {
  for (const path of [
    '/account/edit/someone',
    '/account/view/someone/block',
    '/contact',
    '/contact/import',
    '/dashboard',
    '/event/edit/someone/some-event',
    '/event/view/someone/some-event/attendance',
    '/event/view/someone/some-event/guest',
    '/early-bird/create',
    '/early-bird/leave',
    '/preference/create',
    '/upload',
  ]) {
    appTest(`asks to sign in on ${path}`, async ({ defaultPage }) => {
      await defaultPage.goto(path)

      await expect(defaultPage.page).toHaveURL(
        new RegExp(`/session/create\\?to=${path}$`),
      )
      await expect(
        defaultPage.page.getByText('Sign in to continue'),
      ).toBeVisible()
    })
  }

  appTest(
    'returns to the previous page with the back button',
    async ({ defaultPage }) => {
      const { page } = defaultPage

      await defaultPage.goto('/session/edit')
      await page.getByRole('link', { name: 'Privacy settings' }).click()
      await expect(page).toHaveURL(/\/session\/edit\/privacy$/)

      await page.getByRole('button', BACK).click()
      await expect(page).toHaveURL(/\/session\/edit$/)
    },
  )
})

appTest.describe('back button', () => {
  appTest(
    'follows the browser history after its own back button',
    async ({ defaultPage }) => {
      const { page } = defaultPage

      await defaultPage.goto('/discover')
      await page.getByRole('link', { name: 'Settings' }).click()
      await expect(page).toHaveURL(/\/session\/edit$/)
      await page.getByRole('link', { name: 'Privacy settings' }).click()
      await expect(page).toHaveURL(/\/session\/edit\/privacy$/)

      await page.goBack()
      await expect(page).toHaveURL(/\/session\/edit$/)
      await page.getByRole('link', { name: 'Privacy settings' }).click()
      await expect(page).toHaveURL(/\/session\/edit\/privacy$/)
      await page.getByRole('button', BACK).click()
      await expect(page).toHaveURL(/\/session\/edit$/)

      await page.goBack()
      await expect(page).toHaveURL(/\/discover$/)
    },
  )

  appTest('leads home without a previous page', async ({ defaultPage }) => {
    const { page } = defaultPage

    await defaultPage.goto('/session/edit/language')
    await page.getByRole('button', BACK).click()

    await expect(page).toHaveURL(/\/$/)
  })
})

appTest.describe('settings', () => {
  appTest('is linked once when signed out', async ({ defaultPage }) => {
    await defaultPage.goto('/discover')

    await expect(
      defaultPage.page.getByRole('link', { name: 'Settings' }),
    ).toHaveCount(1)
  })

  authenticatedTest(
    'is linked from the profile only when signed in',
    async ({ defaultPage }) => {
      await defaultPage.goto('/discover')

      await expect(
        defaultPage.page.getByRole('link', { name: 'Settings' }),
      ).toHaveCount(0)
      await defaultPage.goto(`/account/view/${TESTING_ACCOUNT_USERNAME}`)

      await expect(
        defaultPage.page.getByRole('link', { name: 'Settings' }),
      ).toHaveCount(1)
    },
  )
})

authenticatedTest(
  'asks before discarding unsaved changes',
  async ({ defaultPage }) => {
    const { page } = defaultPage

    await defaultPage.goto('/event/create')
    await page.getByLabel('Name', { exact: true }).fill('Unsaved')

    const drawer = page.getByRole('dialog', { name: 'Discard changes' })

    await page.getByRole('button', BACK).click()
    await drawer.getByRole('button', { name: 'Go back' }).click()
    await expect(drawer).toBeHidden()
    await expect(page).toHaveURL(/\/event\/create$/)

    await page.getByRole('button', BACK).click()
    await drawer.getByRole('button', { exact: true, name: 'Discard' }).click()
    await expect(page).not.toHaveURL(/\/event\/create$/)
  },
)

authenticatedTest(
  'asks before discarding unsaved contact changes',
  async ({ defaultPage }) => {
    const { page } = defaultPage

    await defaultPage.goto('/contact/create')
    await page.getByLabel('First name', { exact: true }).fill('Unsaved')

    const drawer = page.getByRole('dialog', { name: 'Discard changes' })

    await page.getByRole('button', BACK).click()
    await drawer.getByRole('button', { name: 'Go back' }).click()
    await expect(drawer).toBeHidden()
    await expect(page).toHaveURL(/\/contact\/create$/)

    await page.getByRole('button', BACK).click()
    await drawer.getByRole('button', { exact: true, name: 'Discard' }).click()
    await expect(page).not.toHaveURL(/\/contact\/create$/)
  },
)

authenticatedTest(
  'leaves without asking once changes are undone',
  async ({ defaultPage }) => {
    const { page } = defaultPage

    await defaultPage.goto('/event/create')
    await page.getByLabel('Name', { exact: true }).fill('Unsaved')
    await page.getByLabel('Name', { exact: true }).fill('')
    const description = page.locator(
      '[contenteditable][aria-label="Description"]',
    )
    await description.fill('Unsaved')
    await description.clear()
    // the editor reports its value debounced
    await page.waitForTimeout(1500)

    await page.getByRole('button', BACK).click()
    await expect(page).not.toHaveURL(/\/event\/create$/)
  },
)

authenticatedTest(
  'follows a link in a drawer and skips the drawer going back',
  async ({ defaultPage }) => {
    const { page } = defaultPage
    const drawer = page.getByRole('dialog', { name: 'Feedback' })

    await defaultPage.goto('/dashboard')
    await page.getByRole('button', { name: 'Give feedback' }).click()
    await drawer.getByRole('link', { name: 'Share an idea' }).click()
    await expect(page).toHaveURL(/\/support\/idea$/)

    await page.goBack()
    await expect(page).toHaveURL(/\/dashboard$/)
    await expect(drawer).toBeHidden()
  },
)

appTest.describe('unfinished pages', () => {
  for (const [path, feature] of [
    ['/attendance', 'participation'],
    ['/notification', 'notifications'],
  ] as const) {
    getFeatureTest([feature])(
      `opens ${path} with its feature flag`,
      async ({ defaultPage }) => {
        const response = await defaultPage.page.goto(path)

        expect(response?.status()).toBe(200)
      },
    )
  }
})
