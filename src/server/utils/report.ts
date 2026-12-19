export const CHANNEL_NAME_REPORT = 'report'

type ReportAccount = { id: string; username: string }

export type ReportNotificationPayload = {
  createdAt: string
  createdBy: ReportAccount | null
  id: string
  reason: string
  targetAccount: ReportAccount | null
  targetEvent: {
    createdByUsername: string
    id: string
    name: string
    slug: string
  } | null
  targetUploadId: string | null
}

const getReportTarget = ({
  payload,
  siteUrl,
}: {
  payload: ReportNotificationPayload
  siteUrl: string
}) => {
  if (payload.targetEvent) {
    const { createdByUsername, id, name, slug } = payload.targetEvent
    return {
      label: `Event "${name}"`,
      lines: [
        `Event: ${name} (${id})`,
        `Url: ${siteUrl}/event/view/${createdByUsername}/${slug}`,
        `Organizer: ${createdByUsername}`,
      ],
    }
  }

  if (payload.targetAccount) {
    const { id, username } = payload.targetAccount
    return {
      label: `Account "${username}"`,
      lines: [
        `Account: ${username} (${id})`,
        `Url: ${siteUrl}/account/view/${username}`,
      ],
    }
  }

  if (payload.targetUploadId) {
    return {
      label: `Upload ${payload.targetUploadId}`,
      lines: [`Upload: ${payload.targetUploadId}`],
    }
  }

  throw new PermanentProcessingError(`Report ${payload.id} has no target`)
}

export const createReportTicket = async ({
  payload,
  siteUrl,
}: {
  payload: ReportNotificationPayload
  siteUrl: string
}) => {
  // retrying cannot help while the api token or url is missing
  if (!zammadConfig)
    throw new PermanentProcessingError(
      `Zammad uninitialized, report ${payload.id} not forwarded`,
    )

  const { createTicket } = useZammad()
  const target = getReportTarget({ payload, siteUrl })

  await createTicket({
    body: [
      `Reason: ${payload.reason}`,
      '',
      ...target.lines,
      '',
      `Reported by: ${payload.createdBy ? `${payload.createdBy.username} (${payload.createdBy.id})` : ''}`,
      `Reported at: ${payload.createdAt}`,
      `Report: ${payload.id}`,
    ].join('\n'),
    customerEmailAddress: 'anonymous@vibetype.app',
    title: `Content Report: ${target.label.substring(0, 100)}`,
  })
}
