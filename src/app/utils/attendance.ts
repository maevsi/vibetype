import { graphql } from '~~/gql/generated'
import { InvitationFeedback } from '~~/gql/generated/graphcache'
import type { EventAttendanceQuery } from '~~/gql/generated/graphql'
import {
  getContactSearchText,
  getContactSortKey,
} from '~~/shared/utils/contact'
import { getGuestFeedback } from '~~/shared/utils/guest'

export const eventAttendanceQuery = graphql(`
  query EventAttendance($slug: String!, $username: String!) {
    accountByUsername(username: $username) {
      eventsByCreatedBy(condition: { slug: $slug }) {
        nodes {
          guestsByEventId {
            nodes {
              attendanceByGuestId {
                checkedOut
                createdAt
                id
                rowId
                updatedAt
              }
              companionCount
              contactByContactId {
                accountByAccountId {
                  id
                  rowId
                  username
                }
                emailAddresses
                firstName
                id
                lastName
                nickname
                phoneNumber
              }
              feedback
              feedbackOverride
              feedbackReason
              id
              rowId
            }
          }
          id
          name
          rowId
          slug
        }
      }
      id
    }
  }
`)

export type AttendanceEvent = NonNullable<
  EventAttendanceQuery['accountByUsername']
>['eventsByCreatedBy']['nodes'][number]
type AttendanceGuestNode = AttendanceEvent['guestsByEventId']['nodes'][number]

export type AttendanceGuest = ReturnType<typeof getAttendanceGuest>

export const getAttendanceGuest = (guest: AttendanceGuestNode) => {
  const attendance = guest.attendanceByGuestId
  const contact = guest.contactByContactId
  const isHere = !!attendance && !attendance.checkedOut

  return {
    attendance,
    companionCount: guest.companionCount,
    feedback: getGuestFeedback(guest),
    feedbackReason: guest.feedbackReason,
    // a check-in after a check-out updates the entry, so its update is the arrival then
    hereSince: isHere ? (attendance.updatedAt ?? attendance.createdAt) : null,
    isHere,
    name: contact ? getContactSortKey(contact) : '',
    rowId: guest.rowId,
    searchText: contact ? getContactSearchText(contact) : '',
  }
}

// guests who declined are not expected, but still count once they are let in
export const getAttendanceSummary = (guests: AttendanceGuest[]) => {
  const here = guests.filter((guest) => guest.isHere)
  const expected = guests.filter(
    (guest) => !guest.isHere && guest.feedback !== InvitationFeedback.Canceled,
  )

  return {
    companionCount: here.reduce((sum, guest) => sum + guest.companionCount, 0),
    expected,
    here,
    total: here.length + expected.length,
  }
}
