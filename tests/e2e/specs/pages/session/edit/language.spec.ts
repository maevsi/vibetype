import { expect } from '@playwright/test'

import { authenticatedTest } from '#tests/e2e/fixtures/authenticatedTest'
import { testVisualRegression } from '#tests/e2e/utils/tests'

authenticatedTest.describe('language', () => {
  authenticatedTest(
    'switches the locale and saves it to the account',
    async ({ defaultPage }) => {
      await defaultPage.goto('/session/edit/language')

      const saved = defaultPage.page.waitForResponse(
        (response) =>
          response.request().postData()?.includes('UpdateOwnContactLanguage') ??
          false,
      )
      await defaultPage.page.getByRole('radio', { name: 'Deutsch' }).click()

      await defaultPage.page.waitForURL(/\/de\/session\/edit\/language$/)
      expect((await (await saved).json()).errors).toBeUndefined()
      await expect(defaultPage.page.getByRole('alert')).toHaveCount(0)
    },
  )

  authenticatedTest(
    'switches the locale from the settings sheet without leaving the settings',
    async ({ defaultPage }) => {
      const { page } = defaultPage

      await defaultPage.goto('/session/edit')
      await page.getByRole('button', { name: 'Language English' }).click()
      await page.getByRole('radio', { name: 'Deutsch' }).click()

      await expect(page).toHaveURL(/\/de\/session\/edit$/)
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(
        page.getByRole('button', { name: 'Sprache Deutsch' }),
      ).toBeVisible()
    },
  )
})

testVisualRegression('/session/edit/language')
