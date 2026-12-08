import { expect, test } from 'vitest'

import { getMapsGeoUrl, getMapsUrls } from '#src/shared/utils/maps'

const location = { latitude: 51.3, longitude: 9.5 }

test('searches the place near the coordinates through a geo link', () => {
  expect(getMapsGeoUrl({ location, text: 'Café, Kassel' })).toBe(
    'geo:51.3,9.5?q=Caf%C3%A9%2C%20Kassel',
  )
})

test('pins the coordinates through a geo link without text', () => {
  expect(getMapsGeoUrl({ location })).toBe('geo:51.3,9.5?q=51.3%2C9.5')
})

test('searches the text through a geo link without coordinates', () => {
  expect(getMapsGeoUrl({ location: null, text: 'Kassel' })).toBe(
    'geo:0,0?q=Kassel',
  )
})

test('links each maps service to the place', () => {
  expect(getMapsUrls({ location, text: 'Café, Kassel' })).toEqual({
    apple: 'https://maps.apple.com/?q=Caf%C3%A9%2C%20Kassel&ll=51.3,9.5',
    google:
      'https://www.google.com/maps/search/?api=1&query=Caf%C3%A9%2C%20Kassel',
    openStreetMap:
      'https://www.openstreetmap.org/?mlat=51.3&mlon=9.5#map=17/51.3/9.5',
  })
})

test('searches the text on each maps service without coordinates', () => {
  expect(getMapsUrls({ location: null, text: 'Kassel' })).toEqual({
    apple: 'https://maps.apple.com/?q=Kassel',
    google: 'https://www.google.com/maps/search/?api=1&query=Kassel',
    openStreetMap: 'https://www.openstreetmap.org/search?query=Kassel',
  })
})

test('returns nothing without coordinates or text', () => {
  expect(getMapsGeoUrl({ location: null, text: null })).toBeUndefined()
  expect(getMapsUrls({ location: null, text: null })).toBeUndefined()
})
