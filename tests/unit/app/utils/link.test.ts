import { describe, expect, test } from 'vitest'

import { getLinkNavigation } from '#src/app/utils/link'

const ORIGIN = 'https://vibetype.app'

describe('getLinkNavigation', () => {
  test('navigates same-origin links client-side', () => {
    expect(
      getLinkNavigation('https://vibetype.app/de/event?q=1#top', ORIGIN),
    ).toEqual({ path: '/de/event?q=1#top' })
    expect(getLinkNavigation('/de/event', ORIGIN)).toEqual({
      path: '/de/event',
    })
  })

  test('confirms links leaving the site', () => {
    expect(getLinkNavigation('https://example.com/a', ORIGIN)).toEqual({
      url: 'https://example.com/a',
    })
    expect(getLinkNavigation('https://notvibetype.de/', ORIGIN)).toEqual({
      url: 'https://notvibetype.de/',
    })
    expect(
      getLinkNavigation('https://vibetype.de.example.com/', ORIGIN),
    ).toEqual({ url: 'https://vibetype.de.example.com/' })
  })

  test('leaves links to trusted sites native', () => {
    expect(getLinkNavigation('https://vibetype.de/', ORIGIN)).toBeUndefined()
    expect(
      getLinkNavigation('https://app.vibetype.app/', ORIGIN),
    ).toBeUndefined()
  })

  test('leaves other schemes native', () => {
    expect(getLinkNavigation('mailto:a@example.com', ORIGIN)).toBeUndefined()
    expect(getLinkNavigation('tel:+491234', ORIGIN)).toBeUndefined()
  })
})
