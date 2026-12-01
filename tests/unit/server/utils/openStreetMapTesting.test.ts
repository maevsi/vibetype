import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

import { describe, expect, test } from 'vitest'

import {
  getTestingNominatimResponse,
  TESTING_NOMINATIM_RESULT,
} from '#src/server/utils/openStreetMapTesting'
import { getAddressFromNominatim } from '#src/shared/utils/address'

const SRC = resolve(import.meta.dirname, '../../../../src')
const TILE_ROUTE = 'server/api/service/openstreetmap/tile/[...tile].get.ts'
const NOMINATIM_UTILS = 'server/utils/nominatim.ts'

const getSourceFiles = (directory: string): string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory())
      return ['node_modules', 'generated'].includes(entry.name)
        ? []
        : getSourceFiles(path)
    return /\.(ts|vue)$/.test(entry.name) ? [path] : []
  })
const sources = ['app', 'server', 'shared'].flatMap((directory) =>
  getSourceFiles(join(SRC, directory)).map((path) => ({
    content: readFileSync(path, 'utf8'),
    path: relative(SRC, path),
  })),
)

// requests made anywhere else would bypass the stand-ins that keep tests from
// reaching OpenStreetMap's services
describe('OpenStreetMap requests', () => {
  test('go to OpenStreetMap hosts other than the website only from the tile route', () => {
    expect(
      sources
        .filter(({ content }) =>
          /\/\/(?!www\.)[a-z.-]*openstreetmap\.org/.test(content),
        )
        .map(({ path }) => path),
    ).toEqual([TILE_ROUTE])
  })

  test('go to Nominatim only from its utils', () => {
    expect(
      sources
        .filter(({ content }) => /\.nominatim\b/.test(content))
        .map(({ path }) => path),
    ).toEqual([NOMINATIM_UTILS])
  })

  // the stand-in has to answer before the call that leaves the server
  test.each([
    [TILE_ROUTE, 'fetchTile(zoom'],
    [NOMINATIM_UTILS, '$fetch<'],
  ])('are answered by a stand-in while testing in %s', (path, request) => {
    const { content } = sources.find((source) => source.path === path)!
    const testingIndex = content.indexOf(
      'useIsTesting({ isCookieEnabled: false })',
    )

    expect(testingIndex).toBeGreaterThan(-1)
    expect(content.indexOf(request)).toBeGreaterThan(testingIndex)
  })
})

describe('getTestingNominatimResponse', () => {
  test('geocodes to the testing event address', () => {
    expect(getTestingNominatimResponse('search')).toEqual([
      TESTING_NOMINATIM_RESULT,
    ])
    expect(getTestingNominatimResponse('reverse')).toEqual(
      TESTING_NOMINATIM_RESULT,
    )
    expect(
      getAddressFromNominatim(TESTING_NOMINATIM_RESULT).address,
    ).toMatchObject({
      city: 'Kassel',
      country: 'Germany',
      line1: 'Virchowstraße 4',
      postalCode: '34121',
    })
  })
})
