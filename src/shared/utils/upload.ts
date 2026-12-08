export const UPLOAD_EDGE_MAXIMUM = 2560
export const UPLOAD_NAME_LENGTH_MAXIMUM = 300

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0) =>
  signature.every((byte, index) => bytes[offset + index] === byte)

export const getImageMimeType = (bytes: Uint8Array) => {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return 'image/jpeg'
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    return 'image/png'
  if (startsWith(bytes, [0x47, 0x49, 0x46, 0x38])) return 'image/gif'
  if (
    startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)
  )
    return 'image/webp'
  // `ftyp` box with an `avif` or `avis` brand
  if (
    startsWith(bytes, [0x66, 0x74, 0x79, 0x70], 4) &&
    (startsWith(bytes, [0x61, 0x76, 0x69, 0x66], 8) ||
      startsWith(bytes, [0x61, 0x76, 0x69, 0x73], 8))
  )
    return 'image/avif'

  return undefined
}

export const getScaledSize = (
  { height, width }: { height: number; width: number },
  maximumEdge: number,
) => {
  const longEdge = Math.max(height, width)

  if (longEdge <= maximumEdge) return { height, width }

  const factor = maximumEdge / longEdge

  return {
    height: Math.max(1, Math.round(height * factor)),
    width: Math.max(1, Math.round(width * factor)),
  }
}
