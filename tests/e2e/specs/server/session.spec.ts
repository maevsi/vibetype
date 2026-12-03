import { expect } from '@playwright/test'

import { JWT_COOKIE_NAME } from '#src/node/static'
import { authenticatedTest } from '#tests/e2e/fixtures/authenticatedTest'

authenticatedTest(
  'renews the session cookie on a page load',
  async ({ defaultPage }) => {
    const response = await defaultPage.page.goto('/dashboard')

    expect(await response?.headerValue('set-cookie')).toContain(
      `${JWT_COOKIE_NAME}=`,
    )
  },
)
