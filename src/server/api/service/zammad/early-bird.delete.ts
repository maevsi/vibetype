import { defineEventHandler } from 'nuxt/server'

export default defineEventHandler(async (event) => {
  await turnstileVerify(event)
  const body = await getBodySafe({ event, schema: schemaFormEarlyBird })
  const { createTicket } = useZammad()

  await createTicket({
    body: `Name: ${body.userName}\nEmail: ${body.userEmailAddress}\n\nThe participant left the Early Bird program. Stop sending them program updates and remove their participation.`,
    customerEmailAddress: body.userEmailAddress,
    title: `Early Bird cancellation: ${body.userName}`,
  })
})
