import { describe, expect, test } from 'vitest'

import {
  EVENT_DRAFT_MAX_AGE_MS,
  getEventDraftImported,
  parseEventDraft,
  serializeEventDraft,
} from '#src/app/utils/eventDraft'

const NOW = Date.UTC(2030, 0, 15)

describe('event draft', () => {
  test('round-trips form values without the header image', () => {
    const raw = serializeEventDraft(
      { headerImageUploadId: 'x', name: 'Party', rowId: '' },
      NOW,
    )

    expect(parseEventDraft(raw, NOW + 1000)).toEqual({ name: 'Party' })
  })

  test('expires after 14 days', () => {
    const raw = serializeEventDraft({ name: 'Party' }, NOW)

    expect(parseEventDraft(raw, NOW + EVENT_DRAFT_MAX_AGE_MS)).toBeDefined()
    expect(parseEventDraft(raw, NOW + EVENT_DRAFT_MAX_AGE_MS + 1)).toBe(
      undefined,
    )
  })

  test('ignores malformed storage', () => {
    for (const raw of [null, '', 'x', '{}', '{"savedAt":1,"values":1}'])
      expect(parseEventDraft(raw, NOW)).toBeUndefined()
  })

  test('prefills a new event', () => {
    expect(
      getEventDraftImported({ name: 'Party', publication: 'draft' }),
    ).toMatchObject({ name: 'Party', publication: 'draft', rowId: '' })
  })
})
