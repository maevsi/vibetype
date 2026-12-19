import { describe, expect, test } from 'vitest'

import { nfcAppUrl } from '#src/app/utils/nfcApp'

// The Android app reads its parameters from the part before `#Intent`, so a return URL with its own query must arrive whole.
const appQuery = (url: string) =>
  new URL(url.slice(0, url.indexOf('#')).replace('intent:', 'vibetype:'))
    .searchParams

describe('nfcAppUrl', () => {
  test('passes the return and write URLs to the app intact', () => {
    const returnUrl =
      'https://vibetype.app/de/event/view/a/b/attendance?guest=1&attendance=2'
    const writeUrl = 'https://vibetype.app/de/attendance/view/2'

    const url = nfcAppUrl({ returnUrl, writeUrl })

    expect(url).toMatch(/#Intent;scheme=vibetype;package=si\.maev\.twa;/)
    expect(appQuery(url).get('return')).toBe(returnUrl)
    expect(appQuery(url).get('write')).toBe(writeUrl)
  })

  test('leaves out the write URL when only reading', () => {
    const url = nfcAppUrl({
      returnUrl: 'https://vibetype.app/attendance/view/2',
    })

    expect(appQuery(url).has('write')).toBe(false)
  })
})
