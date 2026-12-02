/** Builds the link that opens a place in a maps app: Android's `geo:` intent
 * lets the user pick an app, iOS only hands Apple Maps links to its app, and
 * desktop browsers, which mostly lack a `geo:` handler, get OpenStreetMap's
 * web map. Without coordinates, OpenStreetMap searches the text instead. */
export const getMapsUrl = ({
  location,
  platform,
  text,
}: {
  location?: { latitude: number; longitude: number } | null
  platform?: 'android' | 'ios'
  text?: string | null
}) => {
  if (!location)
    return text
      ? `https://www.openstreetmap.org/search?query=${encodeURIComponent(text)}`
      : undefined

  const { latitude, longitude } = location

  if (platform === 'android') return `geo:${latitude},${longitude}?z=16`

  if (platform === 'ios')
    return `https://maps.apple.com/?ll=${latitude},${longitude}${text ? `&q=${encodeURIComponent(text)}` : ''}`

  return `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`
}
