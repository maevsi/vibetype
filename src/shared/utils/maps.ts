type MapsInput = {
  location?: { latitude: number; longitude: number } | null
  text?: string | null
}

/** Builds the `geo:` link that lets Android pick a maps app. A text query
 * searches near the coordinates, so Google Maps opens the place itself instead
 * of a bare pin, while coordinates alone still drop a pin on the spot. */
export const getMapsGeoUrl = ({ location, text }: MapsInput) => {
  if (location) {
    const { latitude, longitude } = location

    return `geo:${latitude},${longitude}?q=${encodeURIComponent(text || `${latitude},${longitude}`)}`
  }

  return text ? `geo:0,0?q=${encodeURIComponent(text)}` : undefined
}

/** Builds the links to the maps services offered where no `geo:` handler is
 * known to exist. The name and address find the place itself, which a pin at
 * the coordinates would not show, and the coordinates stand in without them. */
export const getMapsUrls = ({ location, text }: MapsInput) => {
  const coordinates = location
    ? `${location.latitude},${location.longitude}`
    : undefined
  const query = text || coordinates

  if (!query) return undefined

  return {
    apple: `https://maps.apple.com/?q=${encodeURIComponent(query)}${coordinates ? `&ll=${coordinates}` : ''}`,
    google: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`,
    openStreetMap: location
      ? `https://www.openstreetmap.org/?mlat=${location.latitude}&mlon=${location.longitude}#map=17/${location.latitude}/${location.longitude}`
      : `https://www.openstreetmap.org/search?query=${encodeURIComponent(query)}`,
  }
}
