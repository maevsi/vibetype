import type { H3Event } from 'h3'
import { z } from 'zod'

const pathSegment = z
  .string()
  .max(100)
  .regex(/^[-A-Za-z0-9]+$/)

const eventReportPostBodySchema = z.object({
  eventId: z.uuid(),
  eventName: z.string().max(100),
  eventSlug: pathSegment,
  organizerUsername: pathSegment,
  reason: z.string().min(1).max(2_000),
})

type EventReportPostEvent = H3Event<{
  body: z.input<typeof eventReportPostBodySchema>
}>

// a client that skips this call leaves its report unnoticed; the ticket should come from the database's report insert once the notification rewrite lands
export default defineEventHandler(async (event: EventReportPostEvent) => {
  const { getJwtFromCookie, verifyJwt } = await useJsonWebToken()
  const jwtPayload = await verifyJwt<Jwt>(getJwtFromCookie())

  if (!(jwtPayload?.role === `${SITE_NAME}_account`))
    throw createAppError({
      status: 403,
      statusText: 'This endpoint only available to registered users.',
    })

  const body = await getBodySafe({ event, schema: eventReportPostBodySchema })
  const { siteUrl } = useSiteUrl()
  const { createTicket } = useZammad()

  await createTicket({
    body: [
      `Reason: ${body.reason}`,
      '',
      `Event: ${body.eventName} (${body.eventId})`,
      `Url: ${siteUrl}/event/view/${body.organizerUsername}/${body.eventSlug}`,
      `Organizer: ${body.organizerUsername}`,
      '',
      `Reported by: ${jwtPayload.username} (${jwtPayload.sub})`,
    ].join('\n'),
    customerEmailAddress: 'anonymous@vibetype.app',
    title: `Content Report: Event "${body.eventName}"`,
  })
})
