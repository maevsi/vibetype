import { expect } from '@playwright/test'

import {
  TESTING_ACCOUNT_USERNAME,
  TESTING_EVENT_NAME,
  TESTING_GUEST_ROW_ID,
} from '#src/shared/utils/testing'
import { appTest } from '#tests/e2e/fixtures/appTest'
import { authenticatedTest } from '#tests/e2e/fixtures/authenticatedTest'
import { testVisualRegression } from '#tests/e2e/utils/tests'

const PAGE_PATH = `/event/view/${TESTING_ACCOUNT_USERNAME}`

appTest.describe('with data', () => {
  testVisualRegression(PAGE_PATH)
})

authenticatedTest(
  'opens the invitations of attended events',
  async ({ defaultPage }) => {
    await defaultPage.goto(PAGE_PATH)

    await expect(
      defaultPage.page.getByRole('link', { name: TESTING_EVENT_NAME }),
    ).toHaveAttribute('href', `/guest/view/${TESTING_GUEST_ROW_ID}`)
  },
)
