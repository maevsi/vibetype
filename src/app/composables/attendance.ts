import { useMutation } from '@urql/vue'

import type { AttendanceEvent, AttendanceGuest } from '~/utils/attendance'
import { graphql } from '~~/gql/generated'

export const useEventAttendance = (
  event: MaybeRefOrGetter<AttendanceEvent | undefined>,
) => {
  const executeUrqlRequest = useExecuteUrqlRequest()
  const createMutation = useMutation(
    graphql(`
      mutation AttendanceCreate($input: CreateAttendanceInput!) {
        createAttendance(input: $input) {
          attendance {
            guestByGuestId {
              attendanceByGuestId {
                checkedOut
                createdAt
                id
                rowId
                updatedAt
              }
              id
              rowId
            }
            id
            rowId
          }
        }
      }
    `),
  )
  const updateMutation = useMutation(
    graphql(`
      mutation AttendanceUpdate(
        $attendancePatch: AttendancePatch!
        $rowId: UUID!
      ) {
        updateAttendanceByRowId(
          input: { attendancePatch: $attendancePatch, rowId: $rowId }
        ) {
          attendance {
            checkedOut
            createdAt
            id
            rowId
            updatedAt
          }
        }
      }
    `),
  )

  const guests = computed(() =>
    (toValue(event)?.guestsByEventId.nodes ?? []).map(getAttendanceGuest),
  )
  const summary = computed(() => getAttendanceSummary(guests.value))

  // a guest who left gets their entry back, as each guest has only one
  const checkIn = async (guest: AttendanceGuest, errorMessageI18n: string) => {
    if (guest.attendance) {
      const result = await executeUrqlRequest({
        errorMessageI18n,
        request: updateMutation.executeMutation({
          attendancePatch: { checkedOut: false },
          rowId: guest.attendance.rowId,
        }),
      })

      return result?.data?.updateAttendanceByRowId?.attendance?.rowId
    }

    const result = await executeUrqlRequest({
      errorMessageI18n,
      request: createMutation.executeMutation({
        input: { attendance: { guestId: guest.rowId } },
      }),
    })

    return result?.data?.createAttendance?.attendance?.rowId
  }

  // there is no deleting an entry, so an undone check-in is a check-out
  const checkOut = async (attendanceRowId: string, errorMessageI18n: string) =>
    !!(await executeUrqlRequest({
      errorMessageI18n,
      request: updateMutation.executeMutation({
        attendancePatch: { checkedOut: true },
        rowId: attendanceRowId,
      }),
    }))

  return { checkIn, checkOut, guests, summary }
}
