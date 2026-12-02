import { expect, test } from 'vitest'

import { getBrowserPlatform } from '#src/app/utils/platform'

const ANDROID_USER_AGENT =
  'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36'
const IPHONE_USER_AGENT =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1'
const MAC_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15'

test('detects Android browsers', () => {
  expect(
    getBrowserPlatform({
      maxTouchPoints: 5,
      platform: 'Linux armv8l',
      userAgent: ANDROID_USER_AGENT,
    }),
  ).toBe('android')
})

test('detects iPhone browsers', () => {
  expect(
    getBrowserPlatform({
      maxTouchPoints: 5,
      platform: 'iPhone',
      userAgent: IPHONE_USER_AGENT,
    }),
  ).toBe('ios')
})

test('detects iPads, which report themselves as a Mac', () => {
  expect(
    getBrowserPlatform({
      maxTouchPoints: 5,
      platform: 'MacIntel',
      userAgent: MAC_USER_AGENT,
    }),
  ).toBe('ios')
})

test('leaves desktop browsers without a platform', () => {
  expect(
    getBrowserPlatform({
      maxTouchPoints: 0,
      platform: 'MacIntel',
      userAgent: MAC_USER_AGENT,
    }),
  ).toBeUndefined()
})
