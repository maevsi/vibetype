import { describe, expect, test } from 'vitest'

import {
  getAttendanceGuest,
  getAttendanceSummary,
  type AttendanceEvent,
} from '#src/app/utils/attendance'

type GuestNode = AttendanceEvent['guestsByEventId']['nodes'][number]

const getGuest = ({
  attendance = null,
  companionCount = 0,
  feedback = null,
  firstName,
}: {
  attendance?: { checkedOut: boolean; updatedAt?: string } | null
  companionCount?: number
  feedback?: GuestNode['feedback']
  firstName: string
}) =>
  getAttendanceGuest({
    attendanceByGuestId: attendance && {
      checkedOut: attendance.checkedOut,
      createdAt: '2026-06-01T18:00:00.000Z',
      id: `attendance-${firstName}`,
      rowId: `attendance-${firstName}`,
      updatedAt: attendance.updatedAt ?? null,
    },
    companionCount,
    contactByContactId: {
      accountByAccountId: null,
      emailAddresses: [],
      firstName,
      id: `contact-${firstName}`,
      lastName: null,
      nickname: null,
      phoneNumber: null,
    },
    feedback,
    feedbackOverride: null,
    feedbackReason: null,
    id: `guest-${firstName}`,
    rowId: `guest-${firstName}`,
  })

describe('getAttendanceSummary', () => {
  const summary = getAttendanceSummary([
    getGuest({ feedback: 'accepted', firstName: 'Going' }),
    getGuest({ firstName: 'Silent' }),
    getGuest({ feedback: 'canceled', firstName: 'Declined' }),
    getGuest({
      attendance: { checkedOut: false },
      companionCount: 2,
      feedback: 'canceled',
      firstName: 'LetIn',
    }),
    getGuest({
      attendance: { checkedOut: true },
      companionCount: 1,
      feedback: 'accepted',
      firstName: 'Left',
    }),
  ])

  test('counts a guest as here until they check out', () => {
    expect(summary.here.map(({ name }) => name)).toEqual(['LetIn'])
    expect(summary.companionCount).toBe(2)
  })

  test('expects everyone not here who has not declined', () => {
    expect(summary.expected.map(({ name }) => name)).toEqual([
      'Going',
      'Silent',
      'Left',
    ])
    expect(summary.total).toBe(4)
  })
})

describe('getAttendanceGuest', () => {
  test('takes the update as the arrival of a guest who came back', () => {
    const guest = getGuest({
      attendance: { checkedOut: false, updatedAt: '2026-06-01T21:00:00.000Z' },
      firstName: 'Back',
    })

    expect(guest.hereSince).toBe('2026-06-01T21:00:00.000Z')
  })
})
