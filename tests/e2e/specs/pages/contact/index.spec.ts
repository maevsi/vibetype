import { expect } from '@playwright/test'

import { TESTING_CONTACT_ROW_ID } from '#src/shared/utils/testing'
import { authenticatedTest } from '#tests/e2e/fixtures/authenticatedTest'
import { testVisualRegression } from '#tests/e2e/utils/tests'

const PAGE_PATH = '/contact'

testVisualRegression(PAGE_PATH, false, { test: authenticatedTest })

authenticatedTest(
  'returns to the edited contact without a history entry',
  async ({ defaultPage }) => {
    const { page } = defaultPage
    const hash = `#contact-${TESTING_CONTACT_ROW_ID}`

    await defaultPage.goto('/dashboard')
    await defaultPage.goto(PAGE_PATH)
    await page.locator(`${hash} a`).first().click()
    await expect(page).toHaveURL(
      new RegExp(`/contact/edit/${TESTING_CONTACT_ROW_ID}`),
    )

    await page.getByRole('button', { exact: true, name: 'Back' }).click()
    await expect(page).toHaveURL(new RegExp(`/contact${hash}$`))
    await expect(page.locator(hash)).toBeInViewport()

    await page.goBack()
    await expect(page).not.toHaveURL(/\/contact\/edit\//)
  },
)

authenticatedTest(
  'returns from adding a contact without a history entry',
  async ({ defaultPage }) => {
    const { page } = defaultPage

    await defaultPage.goto('/dashboard')
    await defaultPage.goto(PAGE_PATH)
    await page.getByRole('button', { name: 'Add contact' }).first().click()
    await expect(page).toHaveURL(/\/contact\/create/)

    await page
      .getByRole('textbox', { name: 'Phone number' })
      .fill('+4915112345678')
    await page.getByRole('button', { exact: true, name: 'Save' }).click()
    await expect(page).toHaveURL(/\/contact$/)

    // the list renders once the navigation back to it finished, which a browser back would cancel otherwise
    await expect(page.getByRole('link', { name: 'Ada Lovelace' })).toBeVisible()
    await page.goBack()
    await expect(page).not.toHaveURL(/\/contact/)
  },
)
