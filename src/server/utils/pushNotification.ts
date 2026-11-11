import { getMessaging } from 'firebase-admin/messaging'

const FCM_ERROR_CODE_UNREGISTERED =
  'messaging/registration-token-not-registered'

export const getFcmTokensByAccountId = async (accountId: string) => {
  const rows = await executeQuery(
    sql`SELECT fcm_token FROM vibetype.device WHERE created_by = ${accountId}`,
  )

  return rows
    .map((row) => row.fcm_token as string | null)
    .filter((fcmToken) => fcmToken !== null)
}

// Never throws: a push notification is a courtesy on top of the email, so a failure here must not make the notification's processing retry and send the email again.
export const sendPushNotification = async ({
  accountId,
  notification,
}: {
  accountId: string
  notification: { body: string; title: string }
}) => {
  if (!firebaseAdminApp) return

  try {
    const messaging = getMessaging(firebaseAdminApp)
    const tokens = await getFcmTokensByAccountId(accountId)
    const results = await Promise.allSettled(
      tokens.map((token) => messaging.send({ notification, token })),
    )

    for (const [index, result] of results.entries()) {
      if (result.status === 'fulfilled') continue

      if (result.reason?.code === FCM_ERROR_CODE_UNREGISTERED) {
        await sql`DELETE FROM vibetype.device WHERE fcm_token = ${tokens[index]!}`
        continue
      }

      console.warn('Could not send push notification:', result.reason)
    }
  } catch (error) {
    console.error('Could not send push notifications:', error)
  }
}
