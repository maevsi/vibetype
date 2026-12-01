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
    'keeps the new locale when going back',
    async ({ defaultPage }) => {
      const { page } = defaultPage

      await defaultPage.goto('/session/edit')
      await page.getByRole('link', { name: 'Language' }).click()
      await page.getByRole('radio', { name: 'Deutsch' }).click()
      await page.waitForURL(/\/de\/session\/edit\/language$/)

      await page.goBack()
      await expect(page).toHaveURL(/\/de\/session\/edit$/)
      await expect(page.getByRole('link', { name: 'Sprache' })).toBeVisible()
    },
  )
})

testVisualRegression('/session/edit/language')
