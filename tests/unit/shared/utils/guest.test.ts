import { describe, expect, test } from 'vitest'

import { InvitationFeedback } from '~~/gql/generated/graphcache'
import { getGuestCompanionPatch, getGuestStatus } from '#src/shared/utils/guest'

describe('getGuestCompanionPatch', () => {
  test('requests a total above the approval', () => {
    expect(getGuestCompanionPatch({ companionCount: 2, total: 3 })).toEqual({
      companionCountRequested: 3,
    })
  })

  test('withdraws the request at the approval', () => {
    expect(getGuestCompanionPatch({ companionCount: 2, total: 2 })).toEqual({
      companionCount: 2,
      companionCountRequested: null,
    })
  })

  test('lowers the approval below it', () => {
    expect(getGuestCompanionPatch({ companionCount: 2, total: 0 })).toEqual({
      companionCount: 0,
      companionCountRequested: null,
    })
  })
})

describe('getGuestStatus', () => {
  const invitedAt = '2026-01-01T00:00:00.000Z'

  test('lets the guest feedback win over the invitation mark', () => {
    expect(
      getGuestStatus({
        feedback: InvitationFeedback.Accepted,
        feedbackOverride: null,
        invitedAt,
      }),
    ).toBe(InvitationFeedback.Accepted)
    expect(
      getGuestStatus({
        feedback: InvitationFeedback.Canceled,
        feedbackOverride: null,
        invitedAt: null,
      }),
    ).toBe(InvitationFeedback.Canceled)
  })

  test('lets the override win over the feedback', () => {
    expect(
      getGuestStatus({
        feedback: InvitationFeedback.Canceled,
        feedbackOverride: InvitationFeedback.Accepted,
        invitedAt: null,
      }),
    ).toBe(InvitationFeedback.Accepted)
  })

  test('is invited with only the invitation mark', () => {
    expect(
      getGuestStatus({ feedback: null, feedbackOverride: null, invitedAt }),
    ).toBe('invited')
  })

  test('is uninvited with nothing', () => {
    expect(
      getGuestStatus({
        feedback: null,
        feedbackOverride: null,
        invitedAt: null,
      }),
    ).toBe('uninvited')
  })
})
