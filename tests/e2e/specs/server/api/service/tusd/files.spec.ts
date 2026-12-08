import { expect } from '@playwright/test'

import { appTest } from '#tests/e2e/fixtures/appTest'

appTest('rejects a key that is no tusd id', async ({ request }) => {
  const response = await request.get('/api/service/tusd/files/..%2Fhealth')

  expect(response.status()).toBe(400)
})
