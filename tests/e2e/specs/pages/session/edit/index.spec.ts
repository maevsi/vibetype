import { expect } from '@playwright/test'

import { JWT_COOKIE_NAME } from '#src/node/static'
import { authenticatedTest } from '#tests/e2e/fixtures/authenticatedTest'
import { testVisualRegression } from '#tests/e2e/utils/tests'

const PAGE_PATH = '/session/edit'

testVisualRegression(PAGE_PATH)

authenticatedTest.describe('sign out', () => {
  authenticatedTest(
    'removes the session and returns to the start page',
    async ({ context, defaultPage }) => {
      const { page } = defaultPage

      await defaultPage.goto(PAGE_PATH)
      await page.getByRole('button', { name: 'Sign out' }).click()

      await page.waitForURL(/\/\?signOut/)
      await expect
        .poll(async () =>
          (await context.cookies()).some(
            (cookie) => cookie.name === JWT_COOKIE_NAME,
          ),
        )
        .toBe(false)
    },
  )
})
