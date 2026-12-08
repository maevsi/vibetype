import { describe, expect, test } from 'vitest'

import { getImageMimeType, getScaledSize } from '#src/shared/utils/upload'

describe('getImageMimeType', () => {
  test.each([
    ['image/jpeg', [0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]],
    ['image/png', [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]],
    ['image/gif', [0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0, 0, 0, 0, 0, 0]],
    [
      'image/webp',
      [0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50],
    ],
    [
      'image/avif',
      [0, 0, 0, 0x1c, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66],
    ],
  ])('detects %s', (mimeType, bytes) => {
    expect(getImageMimeType(new Uint8Array(bytes))).toBe(mimeType)
  })

  test('rejects other content and short input', () => {
    expect(
      getImageMimeType(new TextEncoder().encode('<svg xmlns="x"></svg>')),
    ).toBeUndefined()
    expect(getImageMimeType(new Uint8Array([0xff]))).toBeUndefined()
    expect(getImageMimeType(new Uint8Array())).toBeUndefined()
  })
})

describe('getScaledSize', () => {
  test('keeps sizes within the limit', () => {
    expect(getScaledSize({ height: 100, width: 2560 }, 2560)).toEqual({
      height: 100,
      width: 2560,
    })
  })

  test('scales the long edge down and keeps the ratio', () => {
    expect(getScaledSize({ height: 3000, width: 6000 }, 2560)).toEqual({
      height: 1280,
      width: 2560,
    })
    expect(getScaledSize({ height: 5000, width: 4000 }, 2560)).toEqual({
      height: 2560,
      width: 2048,
    })
  })

  test('never collapses an edge to zero', () => {
    expect(getScaledSize({ height: 1, width: 10000 }, 2560).height).toBe(1)
  })
})
