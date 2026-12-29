import { expect, test } from '@playwright/test'

import {
  TESTING_ACCOUNT_USERNAME,
  TESTING_EVENT_SLUG,
} from '#src/shared/utils/testing'

const PAGE_PATH = `/event/view/${TESTING_ACCOUNT_USERNAME}/${TESTING_EVENT_SLUG}`

test('resolves linked messages while rendering several locales at once', async ({
  request,
}) => {
  test.skip(
    process.env.VIO_SERVER === 'static',
    'The static server does not render pages on request.',
  )

  const pages = await Promise.all(
    Array.from({ length: 5 }, () => [PAGE_PATH, `/de${PAGE_PATH}`])
      .flat()
      .map(async (path) => (await request.get(path)).text()),
  )

  for (const page of pages) {
    expect(page).toMatch(/<title>[^<]* (auf|on) Vibetype<\/title>/)
  }
})
