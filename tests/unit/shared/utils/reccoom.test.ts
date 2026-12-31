import { describe, expect, test } from 'vitest'

import {
  getRecurringDates,
  getReccoomCookieHeader,
  getReccoomUniqueUrls,
} from '#src/shared/utils/reccoom'

describe('reccoom helpers', () => {
  test('forwards the jwt as a cookie only when present', () => {
    expect(getReccoomCookieHeader({ cookieName: 'jwt', jwt: 'token' })).toEqual(
      { cookie: 'jwt=token' },
    )
    expect(getReccoomCookieHeader({ cookieName: 'jwt' })).toBeUndefined()
  })

  test('merges fallback and grouped urls without duplicates', () => {
    expect(
      getReccoomUniqueUrls({
        fallbackUrl: 'https://example.com/event',
        urls: [
          'https://example.com/event',
          '',
          'https://tickets.example.com/event',
        ],
      }),
    ).toEqual([
      'https://example.com/event',
      'https://tickets.example.com/event',
    ])
  })

  test('returns further occurrence dates sorted chronologically', () => {
    expect(
      getRecurringDates({
        dates: [
          '2030-08-10T18:00:00+00:00',
          '2030-06-15T18:00:00+00:00',
          '2030-07-13T18:00:00+00:00',
        ],
        start: '2030-06-15T18:00:00+00:00',
      }),
    ).toEqual(['2030-07-13T18:00:00+00:00', '2030-08-10T18:00:00+00:00'])
    expect(getRecurringDates({ dates: [], start: null })).toEqual([])
  })
})
