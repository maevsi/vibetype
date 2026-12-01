import { expect, test } from 'vitest'

import { getMapsUrl } from '#src/shared/utils/maps'

const location = { latitude: 51.3, longitude: 9.5 }

test('lets the Android app pick a maps app through a geo link', () => {
  expect(getMapsUrl({ location, platform: 'android', text: 'Kassel' })).toBe(
    'geo:51.3,9.5?z=16',
  )
})

test('opens Apple Maps in the iOS app', () => {
  expect(getMapsUrl({ location, platform: 'ios', text: 'Café, Kassel' })).toBe(
    'https://maps.apple.com/?ll=51.3,9.5&q=Caf%C3%A9%2C%20Kassel',
  )
})

test('pins the place on OpenStreetMap in the browser', () => {
  expect(getMapsUrl({ location, text: 'Kassel' })).toBe(
    'https://www.openstreetmap.org/?mlat=51.3&mlon=9.5#map=17/51.3/9.5',
  )
})

test('falls back to the encoded OpenStreetMap search', () => {
  expect(getMapsUrl({ location: null, text: 'Café, Kassel' })).toBe(
    'https://www.openstreetmap.org/search?query=Caf%C3%A9%2C%20Kassel',
  )
})

test('returns nothing without coordinates or text', () => {
  expect(getMapsUrl({ location: null, text: null })).toBeUndefined()
})
