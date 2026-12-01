// stand-ins for OpenStreetMap's tile server and Nominatim, which tests must not
// reach: their usage policies forbid automated traffic, and live answers make
// snapshots flaky

// a single pixel in the map's land color, which the map stretches to a tile
export const TESTING_OPENSTREETMAP_TILE = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP49P4lAAWhAstl7N0JAAAAAElFTkSuQmCC',
  'base64',
)

// the address of the testing event, so that geocoding agrees with its data
export const TESTING_NOMINATIM_RESULT = {
  address: {
    city: 'Kassel',
    country: 'Germany',
    country_code: 'de',
    house_number: '4',
    postcode: '34121',
    road: 'Virchowstraße',
  },
  display_name: 'Vibetype, Virchowstraße 4, 34121 Kassel, Germany',
  lat: '51.3116497',
  lon: '9.4767223',
  name: 'Vibetype',
}

export const getTestingNominatimResponse = (path: 'reverse' | 'search') =>
  path === 'reverse' ? TESTING_NOMINATIM_RESULT : [TESTING_NOMINATIM_RESULT]
