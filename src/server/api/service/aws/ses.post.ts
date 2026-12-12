import { $fetch } from 'ofetch'
import { z } from 'zod'

const address = z.string().max(254)

// https://docs.aws.amazon.com/ses/latest/dg/notification-contents.html
const sesNotificationSchema = z.object({
  bounce: z
    .object({
      bounceSubType: z.string(),
      bounceType: z.string(),
      bouncedRecipients: z.array(z.object({ emailAddress: address })),
    })
    .optional(),
  complaint: z
    .object({
      complainedRecipients: z.array(z.object({ emailAddress: address })),
      complaintFeedbackType: z.string().optional(),
    })
    .optional(),
})

export default defineEventHandler(async (event) => {
  const { topicArn } = useRuntimeConfig()[SITE_NAME].email.sns

  if (!topicArn)
    throw createAppError({
      status: 500,
      statusText: 'SNS topic ARN uninitialized',
    })

  // SNS posts json as `text/plain`
  let body: unknown

  try {
    body = JSON.parse(await event.req.text())
  } catch {
    throw createAppError({ status: 400, statusText: 'Invalid JSON' })
  }

  const message = snsMessageSchema.safeParse(body)

  if (!message.success)
    throw createAppError({ status: 400, statusText: 'Validation Error' })

  // any AWS account can sign messages for its own topics, so the topic must be checked too
  if (
    message.data.TopicArn !== topicArn ||
    !(await isSnsMessageAuthentic(message.data))
  )
    throw createAppError({ status: 403, statusText: 'Invalid SNS message' })

  if (message.data.Type === 'SubscriptionConfirmation') {
    if (!message.data.SubscribeURL || !isSnsUrl(message.data.SubscribeURL))
      throw createAppError({ status: 400, statusText: 'Invalid SubscribeURL' })

    await $fetch(message.data.SubscribeURL)
    return
  }

  if (message.data.Type !== 'Notification') return

  const { bounce, complaint } = sesNotificationSchema.parse(
    JSON.parse(message.data.Message),
  )

  // transient bounces such as a full mailbox may resolve, so only permanent ones suppress
  const recipients = [
    ...(bounce?.bounceType === 'Permanent'
      ? bounce.bouncedRecipients.map(({ emailAddress }) => ({
          address: emailAddress,
          reason: bounce.bounceSubType,
          status: 'bounced',
        }))
      : []),
    ...(complaint
      ? complaint.complainedRecipients.map(({ emailAddress }) => ({
          address: emailAddress,
          reason: complaint.complaintFeedbackType ?? null,
          status: 'complained',
        }))
      : []),
  ]

  if (!recipients.length) return

  // postgres rejects an upsert that hits the same row twice
  const recipientsUnique = [
    ...new Map(
      recipients.map((recipient) => [
        recipient.address.toLowerCase(),
        recipient,
      ]),
    ).values(),
  ]

  await executeQuery(
    sql`
      INSERT INTO vibetype_private.email ${sql(recipientsUnique, 'address', 'status', 'reason')}
      ON CONFLICT (address_hash) DO UPDATE SET status = excluded.status, reason = excluded.reason
    `,
  )
})
