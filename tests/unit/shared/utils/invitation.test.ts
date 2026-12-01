import { describe, expect, test } from 'vitest'

import {
  getInvitationText,
  hasInvitationTextLink,
  REGEX_INVITATION_TEXT_BRACE_INVALID,
} from '#src/shared/utils/invitation'

const values = {
  event: 'Summer Party',
  link: 'https://example.com/guest/view/1',
  name: 'Alex',
  organizer: 'sam',
  start: 'Jul 1, 2026, 6:00 PM',
}

describe('getInvitationText', () => {
  test('replaces every placeholder', () => {
    expect(
      getInvitationText({
        template:
          'Hi {name}, {organizer} invites you to {event} on {start}: {link}',
        values,
      }),
    ).toBe(
      'Hi Alex, sam invites you to Summer Party on Jul 1, 2026, 6:00 PM: https://example.com/guest/view/1',
    )
  })

  test('does not expand placeholders inside values', () => {
    expect(
      getInvitationText({
        template: 'Hi {name}!',
        values: { ...values, name: '{link}' },
      }),
    ).toBe('Hi {link}!')
  })

  test('keeps other braces as they are', () => {
    expect(getInvitationText({ template: '{email} }', values })).toBe(
      '{email} }',
    )
  })
})

describe('hasInvitationTextLink', () => {
  test('detects the link placeholder', () => {
    expect(hasInvitationTextLink('Here: {link}')).toBe(true)
    expect(hasInvitationTextLink('Here: {name}')).toBe(false)
  })
})

describe('REGEX_INVITATION_TEXT_BRACE_INVALID', () => {
  test('accepts known placeholders and closing braces', () => {
    expect(
      REGEX_INVITATION_TEXT_BRACE_INVALID.test(
        '{event} {link} {name} {organizer} {start} }',
      ),
    ).toBe(false)
  })

  test.each(['{email}', '{name', '{{name}}', '{ name}'])(
    'rejects %s',
    (text) => {
      expect(REGEX_INVITATION_TEXT_BRACE_INVALID.test(text)).toBe(true)
    },
  )
})
