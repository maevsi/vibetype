import { expect } from '@playwright/test'

import {
  TESTING_ACCOUNT_USERNAME,
  TESTING_ATTENDANCE_ROW_ID,
  TESTING_EVENT_SLUG,
  TESTING_GUEST_ROW_ID,
} from '#src/shared/utils/testing'
import { authenticatedTest } from '#tests/e2e/fixtures/authenticatedTest'
import { PAGE_READY } from '#tests/e2e/utils/constants'

const PAGE_PATH = `/event/view/${TESTING_ACCOUNT_USERNAME}/${TESTING_EVENT_SLUG}/attendance`

authenticatedTest(
  'checks a guest in by name and undoes it',
  async ({ defaultPage }) => {
    const { page } = defaultPage

    await defaultPage.goto(PAGE_PATH)
    await PAGE_READY({ page })
    // a full load refetches every query once the offline cache is attached (`getRefetchBeforeHydrationExchange`), and a refetch answering after the check-in would write back the guest without their attendance
    await page.waitForLoadState('networkidle')

    const [requestCreate] = await Promise.all([
      page.waitForRequest(
        (request) =>
          request.method() === 'POST' &&
          request.postDataJSON()?.operationName === 'AttendanceCreate',
      ),
      page.getByRole('button', { name: 'Check in Jane Doe' }).click(),
    ])

    expect(requestCreate.postDataJSON().variables.input).toMatchObject({
      attendance: { guestId: TESTING_GUEST_ROW_ID },
    })
    await expect(page.getByText('Jane Doe is checked in')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Here · 1' })).toBeVisible()

    const [requestUpdate] = await Promise.all([
      page.waitForRequest(
        (request) =>
          request.method() === 'POST' &&
          request.postDataJSON()?.operationName === 'AttendanceUpdate',
      ),
      page.getByRole('button', { name: 'Undo' }).click(),
    ])

    expect(requestUpdate.postDataJSON().variables).toMatchObject({
      attendancePatch: { checkedOut: true },
      rowId: TESTING_ATTENDANCE_ROW_ID,
    })
    await expect(
      page.getByRole('button', { name: 'Check in Jane Doe' }),
    ).toBeVisible()
  },
)

authenticatedTest(
  'leaves the scanner without returning to it',
  async ({ defaultPage }) => {
    const { page } = defaultPage

    await defaultPage.goto(PAGE_PATH)
    await PAGE_READY({ page })
    await page.getByRole('link', { name: 'Scan ticket' }).click()
    await page.waitForURL(`**${PAGE_PATH}/scan`)
    await page.getByLabel('Close', { exact: true }).click()
    await page.waitForURL(`**${PAGE_PATH}`)
    await page.goBack()

    await expect(page).not.toHaveURL(/\/scan$/)
  },
)
