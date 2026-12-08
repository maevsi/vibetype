import { graphql, useFragment } from '~~/gql/generated'
import type { FragmentType } from '~~/gql/generated'
import type { GuestItemFragment } from '~~/gql/generated/graphql'

// Shared field-shape contract for `Guest` data drilled through many
// components (see `Pick<GuestItemFragment, ...>` usages) and used
// server-side for ical generation.
export const GuestItem = graphql(`
  fragment GuestItem on Guest {
    companionCount
    companionCountRequested
    contactByContactId {
      ...ContactItem
    }
    contactId
    feedback
    feedbackOverride
    feedbackReason
    id
    invitedAt
    rowId
  }
`)

export const getGuestItem = (
  fragment?: FragmentType<typeof GuestItem> | null,
) => useFragment(GuestItem, fragment)

// the organizer's override takes precedence over the guest's own feedback
export const getGuestFeedback = (
  guest: Pick<GuestItemFragment, 'feedback' | 'feedbackOverride'>,
) => guest.feedbackOverride ?? guest.feedback

// a guest who responded counts as invited, whatever the organizer marked
export const getGuestStatus = (
  guest: Pick<GuestItemFragment, 'feedback' | 'feedbackOverride' | 'invitedAt'>,
): NonNullable<GuestItemFragment['feedback']> | 'invited' | 'uninvited' => {
  const feedback = getGuestFeedback(guest)

  if (feedback) return feedback

  return guest.invitedAt ? 'invited' : 'uninvited'
}

// the guest can only lower the approved companions, so a higher total becomes
// a request, and anything else replaces the approval and drops the request
export const getGuestCompanionPatch = ({
  companionCount,
  total,
}: {
  companionCount: number
  total: number
}) =>
  total > companionCount
    ? { companionCountRequested: total }
    : { companionCount: total, companionCountRequested: null }
