import { expect } from '@playwright/test'

import { TESTING_GUEST_ROW_ID } from '#src/shared/utils/testing'
import { appTest } from '#tests/e2e/fixtures/appTest'
import { PAGE_READY } from '#tests/e2e/utils/constants'
import { testOgImage } from '#tests/e2e/utils/tests'

const PAGE_PATH = `/guest/view/${TESTING_GUEST_ROW_ID}`

testOgImage({
  dynamic: {
    de: `/de${PAGE_PATH}`,
    en: PAGE_PATH,
  },
})

// the testing api keeps no state, so the guest it returns after saving gets the saved feedback here, as
// a stateful api would return it, and the sheet confirming it keeps its title
appTest.describe('invitation response', () => {
  for (const { button, feedback, title } of [
    {
      button: 'Accept invitation',
      feedback: 'accepted',
      title: "You're going",
    },
    {
      button: 'Decline invitation',
      feedback: 'canceled',
      title: "You're not going",
    },
  ]) {
    appTest(button, async ({ defaultPage }) => {
      const { page } = defaultPage

      await defaultPage.goto(PAGE_PATH)
      await PAGE_READY({ page })
      await page.route('**/graphql**', async (route) => {
        const response = await route.fetch()
        const json = await response.json()
        if (json.data?.guestByRowId) json.data.guestByRowId.feedback = feedback
        await route.fulfill({ json, response })
      })

      const [request] = await Promise.all([
        page.waitForRequest(
          (request) =>
            request.method() === 'POST' &&
            request.postDataJSON()?.operationName === 'UpdateGuestByRowId',
        ),
        page.getByRole('button', { name: button }).click(),
      ])

      expect(request.postDataJSON().variables.input).toMatchObject({
        guestPatch: { feedback },
        rowId: TESTING_GUEST_ROW_ID,
      })
      await expect(page.getByRole('dialog', { name: title })).toBeVisible()
      // a request still being answered when the test ends would fail the run
      await page.unrouteAll({ behavior: 'ignoreErrors' })
    })
  }
})

appTest(
  'saving the event asks anonymous guests to sign in',
  async ({ defaultPage }) => {
    const { page } = defaultPage

    await defaultPage.goto(PAGE_PATH)
    await PAGE_READY({ page })
    await page.getByRole('button', { name: 'Save event' }).click()

    await expect(page).toHaveURL(`/session/create?to=${PAGE_PATH}`)
  },
)
