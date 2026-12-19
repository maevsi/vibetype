import { useMutation } from '@urql/vue'

import { graphql } from '~~/gql/generated'

// tags carry a link to the check-in, which wristbands at the door can open
export const useAttendanceTag = () => {
  const { t } = useI18n()
  const localePath = useLocalePath()
  const { siteUrlTyped: siteUrl } = useSiteUrl()
  const executeUrqlRequest = useExecuteUrqlRequest()
  const tagSerialNumberUpdateMutation = useMutation(
    graphql(`
      mutation AttendanceTagSerialNumberUpdate(
        $id: UUID!
        $attendancePatch: AttendancePatch!
      ) {
        updateAttendanceByRowId(
          input: { rowId: $id, attendancePatch: $attendancePatch }
        ) {
          attendance {
            id
            rowId
            tagSerialNumber
          }
        }
      }
    `),
  )

  const isNfcSupported = ref(false)
  onMounted(() => {
    isNfcSupported.value = 'NDEFReader' in window
  })

  // resolves with the tag's serial number, `undefined` when it has none, or `null` when writing failed
  const tagWrite = async (data: NDEFMessageSource) => {
    const controller = new AbortController()

    try {
      const reader = new NDEFReader()
      // reading the tag first keeps its serial number, which tells this tag apart from a copy of its link later
      const serialNumber = await nfcTagSerialNumberRead({
        reader,
        signal: controller.signal,
      })
      await reader.write(data)
      return serialNumber
    } catch (error) {
      const errorMessages: Record<string, string> = {
        AbortError: t('globalErrorNfcAbort'),
        NetworkError: t('globalErrorNfcNetwork'),
        NotAllowedError: t('globalErrorNfcNotAllowed'),
        NotReadableError: t('globalErrorNfcNotReadable'),
        NotSupportedError: t('globalErrorNfcNotSupported'),
      }

      toast.warning(t('globalError'), {
        description:
          error instanceof DOMException
            ? (errorMessages[error.name] ?? error.message)
            : String(error),
      })
      return null
    } finally {
      controller.abort()
    }
  }

  // resolves with whether the tag was written
  const attendanceTagWrite = async (attendanceRowId: string) => {
    const serialNumber = await tagWrite({
      records: [
        {
          recordType: 'url',
          data: `https://${siteUrl.host}${localePath({
            name: 'attendance-view-id',
            params: { id: attendanceRowId },
          })}`,
        },
      ],
    })
    if (serialNumber === null) return false

    toast.success(t('globalTagWritten'))

    if (!serialNumber) return true

    await executeUrqlRequest({
      errorMessageI18n: t('globalErrorTagSerialNumberSave'),
      request: tagSerialNumberUpdateMutation.executeMutation({
        id: attendanceRowId,
        attendancePatch: { tagSerialNumber: serialNumber },
      }),
    })

    return true
  }

  return { attendanceTagWrite, isNfcSupported }
}
